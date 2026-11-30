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
 * The same groups while a read runs or waits: only promoters and everyone else are counted so
 * far, and `null` means not known yet.
 */
export function getPendingGroups(setAside: number | null, others: number | null): NotBuyerGroup[] {
  return [
    { label: 'Creators', count: null },
    { label: 'Engineers', count: null },
    { label: 'Bots, promoters', count: setAside },
    { label: 'Others', count: others }
  ];
}

export function getGroupsTotal(groups: NotBuyerGroup[]): number {
  return groups.reduce((sum, group) => sum + (group.count === null ? 0 : group.count), 0);
}
