import { formatCount } from '../lib/format';
import { throttleLatest } from '../lib/throttle';
import type { ReadProgress } from '../types';

const progressGapMilliseconds = 3000;

/** One line about where a read is, for stderr while the user waits. */
export function describeProgress(progress: ReadProgress): string {
  if (progress.stage === 'collecting') return 'Reading the post and everyone who engaged.';
  if (progress.stage === 'sorting') {
    return `Sorted ${formatCount(progress.sortedCount)} of ${formatCount(progress.peopleCount)} people, ${formatCount(progress.buyerCount)} could buy so far.`;
  }
  if (progress.stage === 'checking') {
    return `Checking ${formatCount(progress.candidateCount - progress.checkedCount)} likely buyers for paid promotion.`;
  }
  return 'Writing the answer.';
}

/** Tells progress on stderr every few seconds, never the same line twice in a row. */
export function createProgressPrinter(
  writeError: (text: string) => void
): (progress: ReadProgress) => void {
  const last = { line: '' };
  return throttleLatest((progress: ReadProgress) => {
    const line = describeProgress(progress);
    if (line === last.line) return;
    last.line = line;
    writeError(`${line}\n`);
  }, progressGapMilliseconds);
}
