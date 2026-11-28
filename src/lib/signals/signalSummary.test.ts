import { describe, expect, it } from 'vitest';
import { emptySignalFilters } from './signalConfig';
import { describeFilters, describeReach } from './signalSummary';

describe('describeReach', () => {
  it('names who a watchlist signal watches', () => {
    expect(describeReach('jobChanges', 'watchlist')).toBe('Only your contacts');
    expect(describeReach('fundraising', 'watchlist')).toBe('Only your companies');
    expect(describeReach('fundraising', 'market')).toBe('Any company');
  });
});

describe('describeFilters', () => {
  it('lists only the filters the kind reads', () => {
    expect(
      describeFilters({
        kind: 'jobOffers',
        filters: {
          ...emptySignalFilters,
          jobTitles: ['revops', 'growth'],
          keywords: ['ignored'],
          companySizes: ['11-50']
        }
      })
    ).toBe('revops and growth · 11-50 employees');
  });

  it('is empty when nothing narrows the signal', () => {
    expect(describeFilters({ kind: 'fundraising', filters: emptySignalFilters })).toBe('');
  });
});
