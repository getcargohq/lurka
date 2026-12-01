import type { LoopEvent } from '../types';

/** Each step and how the stats page names it. */
export const LOOP_STEPS: { event: LoopEvent; label: string }[] = [
  { event: 'checked', label: 'Posts checked' },
  { event: 'shareClicked', label: 'Share clicks' },
  { event: 'unlockClicked', label: 'Unlock clicks' },
  { event: 'workspaceChosen', label: 'Workspaces picked' },
  { event: 'unlocked', label: 'Posts unlocked' }
];

/** The UTC days ending on `now`'s, newest first. */
export function getLastDays(now: number, count: number): string[] {
  return Array.from({ length: count }, (_, index) =>
    new Date(now - index * 86_400_000).toISOString().slice(0, 10)
  );
}

/** `part` as a whole percentage of `whole`, or a dash when there is nothing to divide. */
export function formatRate(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–';
}
