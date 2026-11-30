/**
 * Where read results are kept between requests: Redis in production (`redisResultStore`), files
 * under `.cache/` in development (`fileResultStore`). `getResultStore` picks one.
 */
export type ResultStore = {
  get: <Value>(key: string) => Promise<Value | null>;
  /** Several values in one round trip, in the order of `keys`; a missing key is null. */
  getMany: <Value>(keys: string[]) => Promise<(Value | null)[]>;
  write: <Value>(key: string, value: Value) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** Counts one more use of `bucket` and says whether it stayed within `cap`. */
  claim: (bucket: string, cap: number) => Promise<boolean>;
  /** How many uses `bucket` counted so far. */
  count: (bucket: string) => Promise<number>;
  /**
   * Puts `id` first in the list at `key`, once (an id already there moves to the front), and
   * keeps the newest `cap`. The list is read back with `get<string[]>(key)`.
   */
  prepend: (key: string, id: string, cap: number) => Promise<void>;
  /**
   * Puts `id` last in the JSON list at `key` unless it is there already, and says its place
   * from 1. The list is read back with `get<string[]>(key)`.
   */
  enqueue: (key: string, id: string) => Promise<number>;
  /**
   * Moves the head of `lane.queue` into the JSON map of running ids at `lane.running` when a
   * slot and the budget allow, and says which id it started, or null. Entries of the map that
   * started before `limits.staleBefore` are dropped first, so a dead instance never keeps a
   * slot; ids already running are skipped. A start counts one use of the claim bucket
   * `lane.budget`, which must have counted fewer than `limits.budgetCap`.
   */
  startNext: (lane: QueueLane, limits: QueueLimits) => Promise<string | null>;
  /** Takes `id` out of the JSON map of running ids at `key`, freeing its slot. */
  release: (key: string, id: string) => Promise<void>;
};

/** The keys one queue works with. `budget` is a claim bucket, as `claim` takes it. */
export type QueueLane = { queue: string; running: string; budget: string };

/** What `startNext` reads and writes: the waiting ids, the running ones with their start times. */
export type QueueState = { queue: string[]; running: Record<string, number>; used: number };

/** Times are epoch milliseconds. */
export type QueueLimits = {
  concurrency: number;
  budgetCap: number;
  staleBefore: number;
  now: number;
};

export type RedisConnection = {
  url: string;
  token: string;
};

export type RedisStoreOptions = RedisConnection & {
  fetch?: typeof fetch;
  timeoutMilliseconds?: number;
};

/** The hosted workspace whose Cargo meta keeps results. */
export type CargoConnection = { baseURL: string; token: string; workspaceUuid: string | undefined };

export type StoreChoice =
  | { kind: 'cargo'; connection: CargoConnection }
  | { kind: 'redis'; connection: RedisConnection }
  | { kind: 'file' }
  | { kind: 'refused'; message: string };
