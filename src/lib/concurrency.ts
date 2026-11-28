const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/** Runs `run` over every item with at most `limit` at once, keeping the input order. */
export async function mapWithConcurrency<Item, Result>(
  items: Item[],
  limit: number,
  run: (item: Item, index: number) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = new Array(items.length);
  const cursor = { next: 0 };
  const work = async (): Promise<void> => {
    const index = cursor.next;
    if (index >= items.length) return;
    cursor.next += 1;
    results[index] = await run(items[index], index);
    await work();
  };
  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => work()));
  return results;
}

type Pacer = {
  /** Resolves when the next call may start. */
  wait: () => Promise<void>;
};

/**
 * Spaces calls evenly at `perSecond`, the way Cargo spreads an integration's rate limit:
 * the `x` connector allows 10 a second.
 */
export function createPacer(
  perSecond: number,
  sleep: (milliseconds: number) => Promise<void> = wait,
  getNow: () => number = () => Date.now()
): Pacer {
  const gap = 1000 / perSecond;
  const schedule = { nextSlot: 0 };
  return {
    wait: async () => {
      const now = getNow();
      const slot = Math.max(now, schedule.nextSlot);
      schedule.nextSlot = slot + gap;
      if (slot > now) await sleep(slot - now);
    }
  };
}

type Limiter = <Result>(run: () => Promise<Result>) => Promise<Result>;

/** Lets at most `limit` runs through at once; the rest wait their turn in order. */
export function createLimiter(limit: number): Limiter {
  const slots = { active: 0 };
  const waiting: (() => void)[] = [];
  // A finished run hands its slot straight to the next waiting one.
  const release = () => {
    const next = waiting.shift();
    if (next !== undefined) {
      next();
      return;
    }
    slots.active -= 1;
  };
  return async (run) => {
    if (slots.active >= limit) await new Promise<void>((resolve) => waiting.push(resolve));
    else slots.active += 1;
    try {
      return await run();
    } finally {
      release();
    }
  };
}

type RetryOptions<Result> = {
  retries: number;
  delayMilliseconds: number;
  sleep?: (milliseconds: number) => Promise<void>;
  /** A result that is no answer, such as X's `fallbackErrorMessage`, is retried like a failure. */
  isAnswer?: (result: Result) => boolean;
};

/**
 * Runs again on a failure or a non-answer, waiting twice as long each time: rate limits
 * clear on their own. The last failure is thrown.
 */
export async function runWithRetry<Result>(
  run: () => Promise<Result>,
  options: RetryOptions<Result>,
  attempt = 0
): Promise<Result> {
  const sleep = options.sleep !== undefined ? options.sleep : wait;
  const retryOrThrow = async (error: unknown): Promise<Result> => {
    if (attempt >= options.retries) throw error;
    await sleep(options.delayMilliseconds * 2 ** attempt);
    return runWithRetry(run, options, attempt + 1);
  };
  try {
    const result = await run();
    if (options.isAnswer !== undefined && options.isAnswer(result) === false) {
      return retryOrThrow(new NoAnswerError());
    }
    return result;
  } catch (error) {
    return retryOrThrow(error);
  }
}

export class NoAnswerError extends Error {
  constructor() {
    super('The call answered without a result.');
    this.name = 'NoAnswerError';
  }
}
