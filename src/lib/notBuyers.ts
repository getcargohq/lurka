import type { Breakdown, NotBuyerGroup } from '../types';

/** Everyone who could not buy, by group, from a finished sort. */
export function getBreakdownGroups(breakdown: Breakdown): NotBuyerGroup[] {
  return [
    { label: 'Creators', count: breakdown.creators },
    { label: 'Engineers', count: breakdown.engineers },
    { label: 'Bots, promoters', count: breakdown.botsAndPromoters },
    { label: 'Others', count: breakdown.others }
  ];
}

/**
 * While a read runs or waits there is one row: who is sorted so far could still turn out to be
 * creators or engineers, so splitting them early would show numbers that shrink when it ends.
 */
export function getPendingGroups(sortedOthers: number | null): NotBuyerGroup[] {
  return [{ label: 'Everyone else so far', count: sortedOthers }];
}

export function getGroupsTotal(groups: NotBuyerGroup[]): number {
  return groups.reduce((sum, group) => sum + (group.count === null ? 0 : group.count), 0);
}
