import { describe, expect, it } from 'vitest';
import { getBreakdownGroups, getGroupsTotal, getPendingGroups } from './notBuyers';

describe('not buyer groups', () => {
  it('counts every group of a finished sort', () => {
    const groups = getBreakdownGroups({
      couldBuy: 3,
      creators: 4,
      engineers: 5,
      botsAndPromoters: 1,
      others: 2
    });
    expect(groups.map((group) => group.count)).toEqual([4, 5, 1, 2]);
    expect(getGroupsTotal(groups)).toBe(12);
  });

  it('counts everyone else in one row while a read runs, unknown while it waits', () => {
    expect(getGroupsTotal(getPendingGroups(9))).toBe(9);
    expect(getPendingGroups(null)).toEqual([{ label: 'Everyone else so far', count: null }]);
  });
});
