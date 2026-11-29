import 'server-only';
import { z } from 'zod';
import type { ResultStore } from './resultStore.types';

export type RedisConnection = {
  url: string;
  token: string;
};

export type RedisStoreOptions = RedisConnection & {
  fetch?: typeof fetch;
  timeoutMilliseconds?: number;
};

/**
 * Claim buckets are per UTC day, and the landing counts the last seven days of them, so a
 * bucket lives eight days from its first claim and then goes.
 */
export const claimLifetimeSeconds = 8 * 24 * 60 * 60;

const defaultTimeoutMilliseconds = 4000;

/** Keys per MGET, so one answer stays well under Upstash's response size limit. */
const readManyBatch = 50;

/**
 * Takes one slot of the bucket at KEYS[1] when fewer than ARGV[1] are taken. The bucket gets
 * its lifetime (ARGV[2] seconds) the first time, so a busy bucket still expires on schedule.
 */
export const claimScript = `
local used = tonumber(redis.call('GET', KEYS[1]) or '0') or 0
if used >= tonumber(ARGV[1]) then return 0 end
redis.call('INCR', KEYS[1])
if redis.call('TTL', KEYS[1]) < 0 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
return 1
`;

/**
 * Puts ARGV[1] first in the JSON list at KEYS[1], once, keeping the newest ARGV[2]. A value
 * that is not a list is replaced, as the file store does.
 */
export const prependScript = `
local raw = redis.call('GET', KEYS[1])
local list = {}
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then list = decoded end
end
local cap = tonumber(ARGV[2])
if cap < 1 then
  redis.call('SET', KEYS[1], '[]')
  return 0
end
local kept = { ARGV[1] }
for _, entry in ipairs(list) do
  if #kept >= cap then break end
  if type(entry) == 'string' and entry ~= ARGV[1] then kept[#kept + 1] = entry end
end
redis.call('SET', KEYS[1], cjson.encode(kept))
return #kept
`;

/** Puts ARGV[1] last in the JSON list at KEYS[1] unless it is there, and answers its place from 1. */
export const enqueueScript = `
local raw = redis.call('GET', KEYS[1])
local queue = {}
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then queue = decoded end
end
local kept = {}
for _, entry in ipairs(queue) do
  if type(entry) == 'string' then
    if entry == ARGV[1] then return #kept + 1 end
    kept[#kept + 1] = entry
  end
end
kept[#kept + 1] = ARGV[1]
redis.call('SET', KEYS[1], cjson.encode(kept))
return #kept
`;

/**
 * KEYS: the queue list, the map of running ids to start times, the budget's claim bucket.
 * ARGV: concurrency, budget cap, stale-before and now (epoch milliseconds). Drops running
 * entries that started before ARGV[3]; then, when fewer than ARGV[1] run and the bucket counted
 * fewer than ARGV[2], moves the first queued id not already running into the map and counts it
 * in the bucket, which gets its lifetime (ARGV[5] seconds) the first time. Answers that id, or
 * nil. An empty list is written `[]`, since cjson writes an empty table as `{}`.
 */
export const startNextScript = `
local function decode(key)
  local raw = redis.call('GET', key)
  if raw then
    local ok, decoded = pcall(cjson.decode, raw)
    if ok and type(decoded) == 'table' then return decoded end
  end
  return {}
end
local running = {}
local count = 0
for id, startedAt in pairs(decode(KEYS[2])) do
  if type(startedAt) == 'number' and startedAt >= tonumber(ARGV[3]) then
    running[id] = startedAt
    count = count + 1
  end
end
local queue = {}
for _, entry in ipairs(decode(KEYS[1])) do
  if type(entry) == 'string' then queue[#queue + 1] = entry end
end
local used = tonumber(redis.call('GET', KEYS[3]) or '0') or 0
local started = nil
if count < tonumber(ARGV[1]) and used < tonumber(ARGV[2]) then
  while #queue > 0 and started == nil do
    local id = table.remove(queue, 1)
    if running[id] == nil then
      running[id] = tonumber(ARGV[4])
      started = id
    end
  end
end
if #queue == 0 then redis.call('SET', KEYS[1], '[]') else redis.call('SET', KEYS[1], cjson.encode(queue)) end
redis.call('SET', KEYS[2], cjson.encode(running))
if started then
  redis.call('INCR', KEYS[3])
  if redis.call('TTL', KEYS[3]) < 0 then redis.call('EXPIRE', KEYS[3], ARGV[5]) end
end
return started
`;

/** Removes ARGV[1] from the JSON map of running ids at KEYS[1]. */
export const releaseScript = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local ok, running = pcall(cjson.decode, raw)
if not ok or type(running) ~= 'table' or running[ARGV[1]] == nil then return 0 end
running[ARGV[1]] = nil
redis.call('SET', KEYS[1], cjson.encode(running))
return 1
`;

const replySchema = z.union([z.object({ result: z.unknown() }), z.object({ error: z.string() })]);

export class ResultStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResultStoreError';
  }
}

/**
 * Results in Redis over the Upstash REST API (Vercel KV is Upstash), one JSON value per key.
 * Claims and list updates run as Lua scripts, which Redis runs one at a time, so they are
 * atomic across every instance. A failed or slow call throws and is logged: a caller never
 * mistakes an unreachable store for an empty one.
 */
export function createRedisResultStore(options: RedisStoreOptions): ResultStore {
  const send = options.fetch !== undefined ? options.fetch : fetch;
  const timeout =
    options.timeoutMilliseconds !== undefined
      ? options.timeoutMilliseconds
      : defaultTimeoutMilliseconds;
  const endpoint = options.url.replace(/\/+$/, '');

  const call = async (command: (string | number)[], key: string): Promise<unknown> => {
    const label = `Redis ${String(command[0])} ${key}`;
    try {
      const response = await send(endpoint, {
        method: 'POST',
        headers: { authorization: `Bearer ${options.token}`, 'content-type': 'application/json' },
        body: JSON.stringify(command.map(String)),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeout)
      });
      const body = await response.text();
      const parsed = replySchema.safeParse(parseJson(body));
      if (parsed.success === false) {
        throw new Error(`HTTP ${response.status}: ${body.slice(0, 200)}`);
      }
      if ('error' in parsed.data) throw new Error(`HTTP ${response.status}: ${parsed.data.error}`);
      if (response.ok === false) throw new Error(`HTTP ${response.status}`);
      return parsed.data.result;
    } catch (error) {
      const reason =
        error instanceof Error && error.name === 'TimeoutError'
          ? `no answer within ${timeout} ms`
          : error instanceof Error
            ? error.message
            : String(error);
      throw getLoggedError(`${label} failed: ${reason}`);
    }
  };

  const getValue = async (key: string): Promise<unknown> => {
    const raw = z
      .string()
      .nullable()
      .safeParse(await call(['GET', key], key));
    if (raw.success === false) throw getLoggedError(`Redis GET ${key} answered a non-string.`);
    if (raw.data === null) return null;
    const value = parseJson(raw.data);
    if (value === undefined)
      throw getLoggedError(`Redis GET ${key} held a value that is not JSON.`);
    return value;
  };

  const getValues = async (keys: string[]): Promise<unknown[]> => {
    if (keys.length === 0) return [];
    const label = `${keys.length} keys from ${keys[0]}`;
    const raw = z.array(z.string().nullable()).safeParse(await call(['MGET', ...keys], label));
    if (raw.success === false) throw getLoggedError(`Redis MGET ${label} answered a non-list.`);
    return raw.data.map((entry, index) => {
      if (entry === null) return null;
      const value = parseJson(entry);
      if (value === undefined) {
        throw getLoggedError(`Redis MGET ${keys[index]} held a value that is not JSON.`);
      }
      return value;
    });
  };

  return {
    read: async <Value>(key: string) => (await getValue(key)) as Value | null,
    readMany: async <Value>(keys: string[]) => {
      const batches = Array.from({ length: Math.ceil(keys.length / readManyBatch) }, (_, index) =>
        keys.slice(index * readManyBatch, (index + 1) * readManyBatch)
      );
      return (await Promise.all(batches.map(getValues))).flat() as (Value | null)[];
    },
    write: async (key, value) => {
      await call(['SET', key, JSON.stringify(value)], key);
    },
    remove: async (key) => {
      await call(['DEL', key], key);
    },
    claim: async (bucket, cap) => {
      const key = `claims:${bucket}`;
      const claimed = await call(['EVAL', claimScript, 1, key, cap, claimLifetimeSeconds], key);
      return claimed === 1;
    },
    count: async (bucket) =>
      z
        .number()
        .catch(0)
        .parse(await getValue(`claims:${bucket}`)),
    prepend: async (key, id, cap) => {
      await call(['EVAL', prependScript, 1, key, id, cap], key);
    },
    enqueue: async (key, id) => {
      const place = await call(['EVAL', enqueueScript, 1, key, id], key);
      const parsed = z.number().safeParse(place);
      if (parsed.success === false)
        throw getLoggedError(`Redis enqueue ${key} answered a non-number.`);
      return parsed.data;
    },
    startNext: async (lane, limits) => {
      const budget = `claims:${lane.budget}`;
      const started = await call(
        [
          'EVAL',
          startNextScript,
          3,
          lane.queue,
          lane.running,
          budget,
          limits.concurrency,
          limits.budgetCap,
          limits.staleBefore,
          limits.now,
          claimLifetimeSeconds
        ],
        lane.queue
      );
      const parsed = z.string().nullable().safeParse(started);
      if (parsed.success === false) {
        throw getLoggedError(`Redis startNext ${lane.queue} answered a non-string.`);
      }
      return parsed.data;
    },
    release: async (key, id) => {
      await call(['EVAL', releaseScript, 1, key, id], key);
    }
  };
}

function getLoggedError(message: string): ResultStoreError {
  console.error(message);
  return new ResultStoreError(message);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
