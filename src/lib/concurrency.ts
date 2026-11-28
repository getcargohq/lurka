/** Runs `run` over every item with at most `limit` at once, keeping the input order. */
export async function mapWithConcurrency<Item, Result>(
  items: Item[],
  limit: number,
  run: (item: Item, index: number) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await run(items[index], index);
    }
  };
  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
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
  sleep: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
  getNow: () => number = () => Date.now()
): Pacer {
  const gap = 1000 / perSecond;
  let nextSlot = 0;
  return {
    wait: async () => {
      const now = getNow();
      const slot = Math.max(now, nextSlot);
      nextSlot = slot + gap;
      if (slot > now) await sleep(slot - now);
    }
  };
}

type Limiter = <Result>(run: () => Promise<Result>) => Promise<Result>;

/** Lets at most `limit` runs through at once; the rest wait their turn in order. */
export function createLimiter(limit: number): Limiter {
  let active = 0;
  const waiting: (() => void)[] = [];
  // A finished run hands its slot straight to the next waiting one.
  const release = () => {
    const next = waiting.shift();
    if (next !== undefined) {
      next();
      return;
    }
    active -= 1;
  };
  return async (run) => {
    if (active >= limit) await new Promise<void>((resolve) => waiting.push(resolve));
    else active += 1;
    try {
      return await run();
    } finally {
      release();
    }
  };
}
