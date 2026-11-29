import { formatCount, pluralize } from '../lib/format';
import { peopleConfig } from '../lib/lurkaConfig';
import type { PostPreview } from '../types';

/** `email_waterfall` costs about this much per lookup, depending on which provider finds it. */
export const emailCreditsRange = { low: 1, high: 4 } as const;

/** What sorting this many people costs, from the cheapest to the dearest measured read. */
export function estimateSortCredits(sortedCount: number): { low: number; high: number } {
  return {
    low: sortedCount * peopleConfig.creditsPerSortedPerson,
    high: sortedCount * peopleConfig.creditsPerSortedPersonHigh
  };
}

/** "1.6" under 10 credits, "44" from there: the precision a cost estimate deserves. */
export function formatCreditEstimate(credits: number): string {
  if (credits > 0 && credits < 0.1) return 'under 0.1';
  return credits < 10 ? credits.toFixed(1) : formatCount(Math.round(credits));
}

function describeSorting(preview: PostPreview): string {
  const estimate = estimateSortCredits(preview.sortedCount);
  const low = formatCreditEstimate(estimate.low);
  const high = formatCreditEstimate(estimate.high);
  const cost = low === high ? `about ${low} credits` : `about ${low} to ${high} credits`;
  if (preview.sortedCount < preview.engagedCount) {
    return `Sorting the ${formatCount(preview.sortedCount)} most engaged costs ${cost}.`;
  }
  return `Sorting them costs ${cost}.`;
}

function describeEmails(emailCount: number): string {
  if (emailCount === 0) return '';
  return ` Looking up work emails for the ${pluralize(emailCount, 'warmest buyer', 'warmest buyers')} adds about ${emailCreditsRange.low} to ${emailCreditsRange.high} credits each.`;
}

/**
 * The line a check prints before it spends anything on sorting, so the user can say yes:
 * "74 people engaged. Sorting them costs about 1.6 to 3.7 credits. Run with --yes to go on."
 */
export function buildCostLine(preview: PostPreview, emailCount: number): string {
  const engaged = `${pluralize(preview.engagedCount, 'person', 'people')} engaged.`;
  if (preview.engagedCount === 0) return `${engaged} There is nobody to sort.`;
  return `${engaged} ${describeSorting(preview)}${describeEmails(emailCount)} Run with --yes to go on.`;
}

/** The line for emails alone, when this machine kept the sorted answer from a check before. */
export function buildEmailCostLine(emailCount: number, keptAt: string): string {
  return `Using the answer sorted at ${keptAt}.${describeEmails(emailCount)} Run with --yes to go on.`;
}
