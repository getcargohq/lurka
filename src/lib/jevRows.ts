import type { JevRow, PostSummary } from '../types';
import { formatCount } from './format';
import { getBreakdownGroups, getGroupsTotal } from './notBuyers';
import { describeSampleBrief } from './summary';

/** Jev's line once a sort is done. */
export function getDoneJevLine(summary: PostSummary): string {
  return `Done. Sorted ${formatCount(summary.counts.people)} people.`;
}

/** Jev's rows once a sort is done: who was sorted, then how many could buy and how many not. */
export function getDoneJevRows(summary: PostSummary): JevRow[] {
  const { breakdown, counts } = summary;
  const sample = describeSampleBrief(counts);
  return [
    {
      key: 'sample',
      text: sample !== null ? sample : 'everyone who engaged',
      value: `${formatCount(counts.people)} / ${formatCount(counts.people)}`,
      isBuyer: false
    },
    { key: 'buyers', text: 'could buy', value: formatCount(breakdown.couldBuy), isBuyer: true },
    {
      key: 'others',
      text: 'not buyers',
      value: formatCount(getGroupsTotal(getBreakdownGroups(breakdown))),
      isBuyer: false
    }
  ];
}
