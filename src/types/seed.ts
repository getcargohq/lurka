import type { LaunchCandidate } from './autopost';

/** How many seed reads start per UTC day, and from which UTC hour. */
export type SeedLimits = {
  dailyReads: number;
  hourUTC: number;
};

export type SeedSettings =
  | { outcome: 'off' }
  | { outcome: 'missing'; names: string[] }
  | { outcome: 'on'; handles: string[]; limits: SeedLimits };

/** One account's recent posts as X gave them, or why there are none. */
export type SeedTimelineResult =
  | { outcome: 'found'; records: unknown[] }
  | { outcome: 'notFound' }
  | { outcome: 'refused'; failure: string };

/**
 * Why a handle was not read. `noLaunch`, `notFound` and `alreadyRead` are final; `xRefused`,
 * `checkFailed` and `readRefused` are tried again the next day.
 */
export type SeedSkip =
  | 'noLaunch'
  | 'notFound'
  | 'alreadyRead'
  | 'xRefused'
  | 'checkFailed'
  | 'readRefused';

/** What seeding did with one handle. */
export type SeedHandleResult =
  | { outcome: 'picked'; postID: string; engagement: number; ageHours: number }
  | { outcome: 'skipped'; reason: SeedSkip; detail: string };

/** The most engaged post the launch check kept, or null, or why the check failed. */
export type SeedCheckResult =
  | { outcome: 'checked'; launch: LaunchCandidate | null }
  | { outcome: 'failed'; failure: string };

/** The marker a handle gets once it is done with, kept so it is never seeded again. */
export type SeedHandleMarker = { day: string; result: SeedHandleResult };

export type SeedTickReport =
  | { outcome: 'busy' }
  | { outcome: 'waiting' }
  | { outcome: 'doneToday' }
  | { outcome: 'ticked'; readsStarted: number; handles: Record<string, SeedHandleResult> };
