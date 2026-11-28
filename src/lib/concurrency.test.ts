import { describe, expect, it } from 'vitest';
import { createLimiter, mapWithConcurrency, runWithRetry } from './concurrency';

const noWait = async () => {};

describe('concurrency', () => {
  it('maps with a limit, keeping the order', async () => {
    const running = { now: 0, most: 0 };
    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (value) => {
      running.now += 1;
      running.most = Math.max(running.most, running.now);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running.now -= 1;
      return value * 2;
    });
    expect(results).toEqual([2, 4, 6, 8, 10]);
    expect(running.most).toBe(2);
  });

  it('lets a limited number through at once', async () => {
    const limit = createLimiter(1);
    const order: string[] = [];
    await Promise.all([
      limit(async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        order.push('first');
      }),
      limit(async () => {
        order.push('second');
      })
    ]);
    expect(order).toEqual(['first', 'second']);
  });

  it('retries failures and non-answers with a growing wait, then gives up', async () => {
    const waits: number[] = [];
    const calls = { count: 0 };
    const answer = await runWithRetry(
      async () => {
        calls.count += 1;
        return calls.count < 3 ? { fallbackErrorMessage: 'rate limit' } : ['post'];
      },
      {
        retries: 4,
        delayMilliseconds: 100,
        sleep: async (milliseconds) => {
          waits.push(milliseconds);
        },
        isAnswer: (result) => Array.isArray(result)
      }
    );
    expect(answer).toEqual(['post']);
    expect(waits).toEqual([100, 200]);
    await expect(
      runWithRetry(async () => Promise.reject(new Error('down')), {
        retries: 1,
        delayMilliseconds: 1,
        sleep: noWait
      })
    ).rejects.toThrow('down');
  });
});
