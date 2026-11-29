export type Pacer = {
  /** Resolves when the next call may start. */
  wait: () => Promise<void>;
};

export type Limiter = <Result>(run: () => Promise<Result>) => Promise<Result>;

export type RetryOptions<Result> = {
  retries: number;
  delayMilliseconds: number;
  sleep?: (milliseconds: number) => Promise<void>;
  /** A result that is no answer, such as X's `fallbackErrorMessage`, is retried like a failure. */
  isAnswer?: (result: Result) => boolean;
};
