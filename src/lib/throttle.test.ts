import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { throttleLatest } from './throttle';

describe('throttleLatest', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs at once, then once per gap with the latest value only', () => {
    const runs: number[] = [];
    const update = throttleLatest((value: number) => runs.push(value), 1000);

    update(1);
    update(2);
    update(3);
    expect(runs).toEqual([1]);

    vi.advanceTimersByTime(1000);
    expect(runs).toEqual([1, 3]);
  });

  it('runs at once again after a quiet gap', () => {
    const runs: number[] = [];
    const update = throttleLatest((value: number) => runs.push(value), 1000);

    update(1);
    vi.advanceTimersByTime(1500);
    update(2);

    expect(runs).toEqual([1, 2]);
  });
});
