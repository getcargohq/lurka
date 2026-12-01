import 'server-only';
import { zodMetaClaim } from '../../lib/validators';
import { META_BULK_LIMIT } from './cargoMetaAdapter';
import type {
  AttemptResult,
  CargoStoreOptions,
  MetaAdapter,
  MetaClaim,
  MetaEntry,
  TidyQueue,
  TidyRunning
} from './cargoMetaStore.types';
import { encodeMetaKey } from './metaKeys';
import { addToQueue, parseQueue, parseRunning, removeRunning, takeNext } from './queueLane';
import type { ResultStore } from './resultStore.types';
import { CLAIM_LIFETIME_SECONDS, ResultStoreError } from './resultStoreError';

/** Tries of one atomic update before it gives up on a key too busy to win. */
const MAX_ATTEMPTS = 25;
/** Exponential backoff with full jitter: a burst on one key spreads out instead of colliding again. */
const BACKOFF_BASE_MILLISECONDS = 50;
const BACKOFF_CAP_MILLISECONDS = 2000;

/** The largest value Cargo meta keeps under one key, as JSON. */
export const MAX_VALUE_BYTES = 1024 * 1024;

/**
 * Results in Cargo's workspace meta, as the hosted workspace's own keys. Meta has no scripts,
 * so each atomic update is an optimistic loop: read the key with its version,
 * compute the change with the same functions the file store uses, and write it only over that
 * version, trying again when another instance wrote first.
 */
export function createCargoResultStore(
  adapter: MetaAdapter,
  options: CargoStoreOptions = {}
): ResultStore {
  const sleep = options.sleep !== undefined ? options.sleep : waitFor;
  const getNow = options.now !== undefined ? options.now : Date.now;

  const retry = async <Value>(
    label: string,
    attempt: () => Promise<AttemptResult<Value>>,
    tries = 1
  ): Promise<Value> => {
    const outcome = await attempt();
    if (outcome.outcome === 'done') return outcome.value;
    if (tries >= MAX_ATTEMPTS) {
      throw getLoggedError(`Cargo meta ${label} lost ${MAX_ATTEMPTS} conflicting writes in a row.`);
    }
    const ceiling = Math.min(
      BACKOFF_CAP_MILLISECONDS,
      BACKOFF_BASE_MILLISECONDS * 2 ** (tries - 1)
    );
    await sleep(Math.random() * ceiling);
    return retry(label, attempt, tries + 1);
  };

  const getRaw = (key: string) => adapter.get(encodeMetaKey(key));

  const getEntries = async (keys: string[]): Promise<(MetaEntry | null)[]> => {
    const batches = Array.from({ length: Math.ceil(keys.length / META_BULK_LIMIT) }, (_, index) =>
      keys.slice(index * META_BULK_LIMIT, (index + 1) * META_BULK_LIMIT)
    );
    const found = await Promise.all(
      batches.map((batch) => adapter.getBulk(batch.map(encodeMetaKey)))
    );
    return keys.map((key, index) => {
      const batch = found[Math.floor(index / META_BULK_LIMIT)];
      const entry = batch !== undefined ? batch.get(encodeMetaKey(key)) : undefined;
      return entry !== undefined ? entry : null;
    });
  };

  /** A claim bucket as stored; a missing, unreadable or expired one starts afresh. */
  const getClaim = (entry: MetaEntry | null, now: number): MetaClaim => {
    const parsed = zodMetaClaim.safeParse(entry !== null ? entry.value : null);
    if (parsed.success === false || parsed.data.expiresAt <= now) {
      return { used: 0, expiresAt: now + CLAIM_LIFETIME_SECONDS * 1000 };
    }
    return parsed.data;
  };

  const getVersion = (entry: MetaEntry | null) => (entry !== null ? entry.version : 0);

  const claim = (bucket: string, cap: number) =>
    retry<boolean>(`claim ${bucket}`, async () => {
      const key = encodeMetaKey(`claims:${bucket}`);
      const entry = await adapter.get(key);
      const now = getNow();
      const current = getClaim(entry, now);
      if (current.used >= cap) return { outcome: 'done', value: false };
      const written = await adapter.set(
        key,
        { used: current.used + 1, expiresAt: current.expiresAt },
        {
          ifVersion: getVersion(entry),
          expiresInSeconds: Math.max(1, Math.ceil((current.expiresAt - now) / 1000))
        }
      );
      return written.outcome === 'written'
        ? { outcome: 'done', value: true }
        : { outcome: 'conflict' };
    });

  /** Writes `value` over the version read, or reports that another instance wrote first. */
  const writeOver = async (
    key: string,
    entry: MetaEntry | null,
    value: unknown
  ): Promise<boolean> => {
    const written = await adapter.set(encodeMetaKey(key), value, { ifVersion: getVersion(entry) });
    return written.outcome === 'written';
  };

  const release = (key: string, id: string) =>
    retry<null>(`release ${key}`, async () => {
      const entry = await getRaw(key);
      if (entry === null) return { outcome: 'done', value: null };
      const running = parseRunning(entry.value);
      if (id in running === false) return { outcome: 'done', value: null };
      return (await writeOver(key, entry, removeRunning(running, id))) === true
        ? { outcome: 'done', value: null }
        : { outcome: 'conflict' };
    });

  const dropFromQueue = (key: string, ids: string[]) =>
    retry<null>(`queue ${key}`, async () => {
      const entry = await getRaw(key);
      const queue = parseQueue(entry !== null ? entry.value : null);
      const kept = queue.filter((id) => ids.includes(id) === false);
      if (kept.length === queue.length) return { outcome: 'done', value: null };
      return (await writeOver(key, entry, kept)) === true
        ? { outcome: 'done', value: null }
        : { outcome: 'conflict' };
    });

  /** With nothing started, drops stale entries and running ids from the line, if no one wrote meanwhile. */
  const tidyLane = async (running: TidyRunning, queue: TidyQueue) => {
    if (Object.keys(running.after).length < Object.keys(running.before).length) {
      await writeOver(running.key, running.entry, running.after);
    }
    if (queue.after.length < queue.before.length) {
      await writeOver(queue.key, queue.entry, queue.after);
    }
  };

  return {
    get: async <Value>(key: string) => {
      const entry = await getRaw(key);
      return (entry !== null ? entry.value : null) as Value | null;
    },
    getMany: async <Value>(keys: string[]) =>
      (await getEntries(keys)).map((entry) =>
        entry !== null ? entry.value : null
      ) as (Value | null)[],
    write: async (key, value) => {
      // Meta refuses null; a missing key reads back as null all the same.
      if (value === null) {
        await adapter.remove(encodeMetaKey(key));
        return;
      }
      const bytes = Buffer.byteLength(JSON.stringify(value), 'utf8');
      if (bytes > MAX_VALUE_BYTES) {
        throw getLoggedError(
          `The value for ${key} is ${bytes} bytes of JSON; Cargo meta keeps at most ${MAX_VALUE_BYTES}.`
        );
      }
      await adapter.set(encodeMetaKey(key), value, {});
    },
    remove: async (key) => {
      await adapter.remove(encodeMetaKey(key));
    },
    claim,
    count: async (bucket) => {
      const entry = await adapter.get(encodeMetaKey(`claims:${bucket}`));
      return getClaim(entry, getNow()).used;
    },
    prepend: (key, id, cap) =>
      retry<undefined>(`prepend ${key}`, async () => {
        const entry = await getRaw(key);
        const list = parseQueue(entry !== null ? entry.value : null);
        const kept = cap < 1 ? [] : [id, ...list.filter((entry) => entry !== id)].slice(0, cap);
        return (await writeOver(key, entry, kept)) === true
          ? { outcome: 'done', value: undefined }
          : { outcome: 'conflict' };
      }),
    enqueue: (key, id) =>
      retry<number>(`enqueue ${key}`, async () => {
        const entry = await getRaw(key);
        const queue = parseQueue(entry !== null ? entry.value : null);
        const added = addToQueue(queue, id);
        if (added.queue === queue) return { outcome: 'done', value: added.place };
        return (await writeOver(key, entry, added.queue)) === true
          ? { outcome: 'done', value: added.place }
          : { outcome: 'conflict' };
      }),
    /**
     * Three keys, written in an order that never starts a post twice and never keeps a slot:
     * 1. the running map, over the version read: winning it is the start, and an instance that
     *    loses it reads again, so two never start the same id or take more slots than allowed;
     * 2. the day's budget, as a claim: when the budget filled meanwhile, the id leaves the map;
     * 3. the queue: the started id and the running ids skipped before it leave the line.
     * An instance that dies after 1 leaves its id running until the stale line frees the slot,
     * and still queued; another start skips it as running and drops it from the line. One that
     * dies before 2 leaves the start uncounted in the budget.
     */
    startNext: (lane, limits) =>
      retry<string | null>(`startNext ${lane.queue}`, async () => {
        const budgetKey = `claims:${lane.budget}`;
        const [queueEntry = null, runningEntry = null, budgetEntry = null] = await getEntries([
          lane.queue,
          lane.running,
          budgetKey
        ]);
        const state = {
          queue: parseQueue(queueEntry !== null ? queueEntry.value : null),
          running: parseRunning(runningEntry !== null ? runningEntry.value : null),
          used: getClaim(budgetEntry, getNow()).used
        };
        const next = takeNext(state, limits);
        if (next.startedID === null) {
          await tidyLane(
            { key: lane.running, entry: runningEntry, before: state.running, after: next.running },
            { key: lane.queue, entry: queueEntry, before: state.queue, after: next.queue }
          );
          return { outcome: 'done', value: null };
        }
        if ((await writeOver(lane.running, runningEntry, next.running)) === false) {
          return { outcome: 'conflict' };
        }
        if ((await claim(lane.budget, limits.budgetCap)) === false) {
          await release(lane.running, next.startedID);
          return { outcome: 'done', value: null };
        }
        await dropFromQueue(
          lane.queue,
          state.queue.slice(0, state.queue.length - next.queue.length)
        );
        return { outcome: 'done', value: next.startedID };
      }),
    release: async (key, id) => {
      await release(key, id);
    }
  };
}

const waitFor = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });

function getLoggedError(message: string): ResultStoreError {
  console.error(message);
  return new ResultStoreError(message);
}
