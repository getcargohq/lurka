/**
 * Where read results are kept between requests. v1 keeps them in memory and in `.cache/`;
 * a key-value store such as Vercel KV can replace it behind the same five methods.
 */
export type ResultStore = {
  read: <Value>(key: string) => Promise<Value | null>;
  write: <Value>(key: string, value: Value) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** Counts one more use of `bucket` and says whether it stayed within `cap`. */
  claim: (bucket: string, cap: number) => Promise<boolean>;
  /** How many uses `bucket` counted so far. */
  count: (bucket: string) => Promise<number>;
};
