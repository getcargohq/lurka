/**
 * Where read results are kept between requests: Redis in production (`redisResultStore`), files
 * under `.cache/` in development (`fileResultStore`). `getResultStore` picks one.
 */
export type ResultStore = {
  read: <Value>(key: string) => Promise<Value | null>;
  write: <Value>(key: string, value: Value) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** Counts one more use of `bucket` and says whether it stayed within `cap`. */
  claim: (bucket: string, cap: number) => Promise<boolean>;
  /** How many uses `bucket` counted so far. */
  count: (bucket: string) => Promise<number>;
  /**
   * Puts `id` first in the list at `key`, once (an id already there moves to the front), and
   * keeps the newest `cap`. The list is read back with `read<string[]>(key)`.
   */
  prepend: (key: string, id: string, cap: number) => Promise<void>;
};
