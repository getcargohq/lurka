import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { getLastDays, LOOP_STEPS } from '../lib/loopStats';
import type { LoopDay, LoopEvent } from '../types';
import { getResultStore } from './store/resultStore';

/** Counters never refuse: the cap only has to sit above any real day. */
const COUNTER_CAP = 1_000_000_000;

/**
 * Counts one step of the share loop for today (UTC). Counting must never break the step it
 * counts, so a store that fails is logged and ignored.
 */
export async function recordLoopEvent(event: LoopEvent): Promise<void> {
  try {
    await getResultStore().claim(
      getBucket(event, new Date().toISOString().slice(0, 10)),
      COUNTER_CAP
    );
  } catch (error) {
    console.error(`Could not count ${event}: ${String(error)}`);
  }
}

/** Every step's count for each of the last `days` UTC days, newest first. */
export async function getLoopDays(now: number, days: number): Promise<LoopDay[]> {
  const store = getResultStore();
  return Promise.all(
    getLastDays(now, days).map(async (day) => {
      const counts = await Promise.all(
        LOOP_STEPS.map(async ({ event }) => [event, await store.count(getBucket(event, day))])
      );
      return { day, counts: Object.fromEntries(counts) as Record<LoopEvent, number> };
    })
  );
}

/** Whether `key` opens the stats page: it must match LURKA_STATS_KEY, which must be set. */
export function isStatsKey(key: string): boolean {
  const expected = process.env.LURKA_STATS_KEY;
  if (expected === undefined || expected.length < 16) return false;
  const given = Buffer.from(key);
  const wanted = Buffer.from(expected);
  return given.length === wanted.length && timingSafeEqual(given, wanted) === true;
}

const getBucket = (event: LoopEvent, day: string) => `loop:${event}:${day}`;
