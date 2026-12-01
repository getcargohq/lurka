import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../types';
import { getDoneJevLine, getDoneJevRows } from './jevRows';
import { getAt } from './testFixtures';

function buildSummary(people: number, engaged: number): PostSummary {
  return {
    post: {
      postID: '1',
      text: 'A post',
      createdAt: '2026-11-27T12:00:00.000Z',
      viewCount: 900,
      replyCount: 10,
      repostCount: 4,
      quoteCount: 2,
      authorHandle: 'user',
      authorName: 'User',
      authorImageURL: ''
    },
    counts: { reposts: 4, replies: 10, quotes: 2, engaged, people },
    breakdown: { couldBuy: 3, creators: 4, engineers: 2, botsAndPromoters: 1, others: 6 },
    previews: [],
    sellsTo: 'a CRM',
    judgedAt: '2026-11-27T12:00:00.000Z'
  };
}

describe('Jev once the sort is done', () => {
  it('says how many people it sorted', () => {
    expect(getDoneJevLine(buildSummary(1500, 4753))).toBe('Done. Sorted 1,500 people.');
  });

  it('lists who was sorted, then could buy and not buyers', () => {
    expect(getDoneJevRows(buildSummary(16, 16))).toEqual([
      { key: 'sample', text: 'everyone who engaged', value: '16 / 16', isBuyer: false },
      { key: 'buyers', text: 'could buy', value: '3', isBuyer: true },
      { key: 'others', text: 'not buyers', value: '13', isBuyer: false }
    ]);
  });

  it('says when only the most engaged were sorted', () => {
    expect(getAt(getDoneJevRows(buildSummary(500, 4753)), 0).text).toBe(
      'the 500 most engaged, writers first'
    );
  });
});
