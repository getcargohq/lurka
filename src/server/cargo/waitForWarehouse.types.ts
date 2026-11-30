/** Test seams for waiting on the warehouse: how to pause and what time it is. */
export type WaitOptions = {
  sleep?: (milliseconds: number) => Promise<void>;
  now?: () => number;
};
