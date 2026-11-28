import type { ReadProgress } from '../types';
import { formatCount } from './format';

/** The live line under a read in progress, in plain words. */
export function describeProgress(progress: ReadProgress | null): string {
  if (progress === null || progress.stage === 'post') return 'Reading the post…';
  if (progress.stage === 'people') {
    return `Found ${formatCount(progress.peopleCount)} people who engaged. Working out who the author sells to…`;
  }
  if (progress.stage === 'judging') {
    return `Judged ${formatCount(progress.judgedCount)} of ${formatCount(progress.peopleCount)} people…`;
  }
  if (progress.stage === 'emails') return 'Looking up work emails for the buyers…';
  return 'Saving to your workspace…';
}

/** How far along, from 0 to 1, for the progress bar. */
export function measureProgress(progress: ReadProgress | null): number {
  if (progress === null || progress.stage === 'post') return 0.05;
  if (progress.stage === 'people') return 0.15;
  if (progress.stage === 'judging') {
    return (
      0.15 + 0.75 * (progress.peopleCount > 0 ? progress.judgedCount / progress.peopleCount : 0)
    );
  }
  return 0.95;
}
