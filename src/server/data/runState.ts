import type { StoredRun } from '../../types';

/** A run that has said nothing for this long died with its instance: it can start again. */
export const staleRunMilliseconds = 15 * 60 * 1000;

export function isRunStale(run: StoredRun<unknown>, now: number): boolean {
  return run.status === 'running' && now - new Date(run.startedAt).getTime() > staleRunMilliseconds;
}

/** Whether a new read may start: never read, failed, or stuck. */
export function canStartRun(run: StoredRun<unknown> | null, now: number): boolean {
  if (run === null) return true;
  if (run.status === 'failed') return true;
  return isRunStale(run, now);
}

export function describeRunError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
