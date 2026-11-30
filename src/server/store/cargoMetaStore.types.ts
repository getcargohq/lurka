/** One key of Cargo's workspace meta as read: its value and the version a conditional write names. */
export type MetaEntry = { value: unknown; version: number };

/**
 * `ifVersion` writes only over that version, 0 meaning only while the key is missing;
 * `expiresInSeconds` makes the key go after that long.
 */
export type MetaWriteOptions = { ifVersion?: number; expiresInSeconds?: number };

export type MetaWriteOutcome =
  | { outcome: 'written'; version: number }
  | { outcome: 'versionMismatch' };

/**
 * What the Cargo store needs from Cargo's workspace meta, in one place, so the store never
 * depends on how the API client names its methods.
 */
export type MetaAdapter = {
  get: (key: string) => Promise<MetaEntry | null>;
  /** At most `metaBulkLimit` keys; a missing or expired key is absent from the map. */
  getBulk: (keys: string[]) => Promise<Map<string, MetaEntry>>;
  set: (key: string, value: unknown, options: MetaWriteOptions) => Promise<MetaWriteOutcome>;
  remove: (key: string) => Promise<void>;
};

export type HttpMetaAdapterOptions = {
  baseURL: string;
  token: string;
  workspaceUuid: string | undefined;
  fetch?: typeof fetch;
  timeoutMilliseconds?: number;
};

export type CargoStoreOptions = {
  /** Waits between conflicting attempts; tests pass one that does not wait. */
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => number;
  /** Names the parts of a value too big for one key. */
  getWriteID?: () => string;
};

/** One try of an atomic update: done with its answer, or lost to a concurrent write. */
export type AttemptOutcome<Value> = { outcome: 'done'; value: Value } | { outcome: 'conflict' };

/** A claim bucket kept in Cargo's meta: uses so far, and when the bucket goes (epoch ms). */
export type MetaClaim = { used: number; expiresAt: number };

/** The running map before and after `takeNext`, with the entry its version comes from. */
export type TidyRunning = {
  key: string;
  entry: MetaEntry | null;
  before: Record<string, number>;
  after: Record<string, number>;
};

/** The queue before and after `takeNext`, with the entry its version comes from. */
export type TidyQueue = { key: string; entry: MetaEntry | null; before: string[]; after: string[] };
