import 'server-only';
import { z } from 'zod';
import { zodRedisReply } from '../../lib/validators';
import {
  claimScript,
  enqueueScript,
  prependScript,
  releaseScript,
  startNextScript
} from './redisScripts';
import type { RedisStoreOptions, ResultStore } from './resultStore.types';

/**
 * Claim buckets are per UTC day, and the landing counts the last seven days of them, so a
 * bucket lives eight days from its first claim and then goes.
 */
export const claimLifetimeSeconds = 8 * 24 * 60 * 60;

const defaultTimeoutMilliseconds = 4000;

/** Keys per MGET, so one answer stays well under Upstash's response size limit. */
const keysPerBatch = 50;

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
      const parsed = zodRedisReply.safeParse(parseJson(body));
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
    get: async <Value>(key: string) => (await getValue(key)) as Value | null,
    getMany: async <Value>(keys: string[]) => {
      const batches = Array.from({ length: Math.ceil(keys.length / keysPerBatch) }, (_, index) =>
        keys.slice(index * keysPerBatch, (index + 1) * keysPerBatch)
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
