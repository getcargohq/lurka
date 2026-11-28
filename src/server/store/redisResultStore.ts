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

  return {
    read: async <Value>(key: string) => (await getValue(key)) as Value | null,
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
