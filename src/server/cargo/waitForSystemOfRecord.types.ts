/** Test seams for waiting on the system of record: how to pause and what time it is. */
export type WaitOptions = {
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => number;
};
