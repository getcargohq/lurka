import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../types';
import { pickRecent, rankPosts, rankProofPosts } from './leaderboard';
import { getAt } from './testFixtures';

function buildSummary(
  postID: string,
  couldBuy: number,
  engaged: number,
  judgedAt: string
): PostSummary {
  return {
    post: {
      postID,
      text: `Post ${postID}`,
      createdAt: '2026-11-20T10:00:00.000Z',
      viewCount: 1000,
      replyCount: 1,
      repostCount: 1,
      quoteCount: 1,
      authorHandle: `author${postID}`,
      authorName: '',
      authorImageURL: ''
    },
    counts: { reposts: 1, replies: 1, quotes: 1, engaged, people: engaged },
    breakdown: {
      couldBuy,
      creators: engaged - couldBuy,
      engineers: 0,
      botsAndPromoters: 0,
      others: 0
    },
    previews: [],
    sellsTo: 'GTM tools',
    judgedAt
  };
}

// Saturday 2026-11-28: the week started on Monday 2026-11-23.
const NOW = Date.parse('2026-11-28T15:00:00.000Z');

describe('the week', () => {
  it('starts on Monday at midnight UTC, Monday included', () => {
    const getWeekStart = (at: number) => rankPosts([], at, 25).weekStart;

    expect(getWeekStart(NOW)).toBe('2026-11-23');
    expect(getWeekStart(Date.parse('2026-11-23T00:00:00.000Z'))).toBe('2026-11-23');
    expect(getWeekStart(Date.parse('2026-11-22T23:59:00.000Z'))).toBe('2026-11-16');
    expect(getWeekStart(Date.parse('2026-11-29T23:59:00.000Z'))).toBe('2026-11-23');
  });
});

describe('the leaderboard', () => {
  it('ranks this week’s reads by people who could buy, then share, then the newer read', () => {
    const board = rankPosts(
      [
        buildSummary('small', 3, 10, '2026-11-27T10:00:00.000Z'),
        buildSummary('big', 20, 200, '2026-11-24T10:00:00.000Z'),
        buildSummary('sharper', 20, 50, '2026-11-25T10:00:00.000Z'),
        buildSummary('last-week', 90, 100, '2026-11-22T23:00:00.000Z'),
        buildSummary('nobody', 0, 40, '2026-11-26T10:00:00.000Z'),
        buildSummary('tie-old', 3, 10, '2026-11-23T10:00:00.000Z')
      ],
      NOW,
      10
    );
    expect(board.weekStart).toBe('2026-11-23');
    expect(board.posts.map((entry) => [entry.rank, entry.post.postID])).toEqual([
      [1, 'sharper'],
      [2, 'big'],
      [3, 'small'],
      [4, 'tie-old']
    ]);
    expect(getAt(board.posts, 0).share).toBe(0.4);
  });

  it('is empty in a week nobody checked a post with buyers, and keeps to its size', () => {
    expect(rankPosts([], NOW, 10).posts).toEqual([]);
    const many = Array.from({ length: 30 }, (_, index) =>
      buildSummary(String(index), index + 1, 100, '2026-11-26T10:00:00.000Z')
    );
    const board = rankPosts(many, NOW, 25);
    expect(board.posts).toHaveLength(25);
    expect(getAt(board.posts, 0).couldBuy).toBe(30);
  });
});

describe('a guide’s proof', () => {
  it('ranks reads from any week by people who could buy, skips zero, and keeps to its count', () => {
    const proof = rankProofPosts(
      [
        buildSummary('this-week', 3, 10, '2026-11-27T10:00:00.000Z'),
        buildSummary('last-month', 40, 100, '2026-10-20T10:00:00.000Z'),
        buildSummary('nobody', 0, 40, '2026-11-26T10:00:00.000Z'),
        buildSummary('last-week', 9, 100, '2026-11-18T10:00:00.000Z'),
        buildSummary('fourth', 1, 100, '2026-11-18T10:00:00.000Z')
      ],
      3
    );
    expect(proof.map((entry) => [entry.rank, entry.post.postID])).toEqual([
      [1, 'last-month'],
      [2, 'last-week'],
      [3, 'this-week']
    ]);
  });
});

describe('the landing’s recent answers', () => {
  it('features the most buyers among the latest, keeps the rest newest first, skips zero', () => {
    const recent = pickRecent(
      [
        buildSummary('newest', 4, 30, '2026-11-28T10:00:00.000Z'),
        buildSummary('zero', 0, 30, '2026-11-28T09:00:00.000Z'),
        buildSummary('best', 12, 30, '2026-11-27T10:00:00.000Z'),
        buildSummary('older', 2, 30, '2026-11-26T10:00:00.000Z')
      ],
      7
    );
    expect(recent.featured !== null ? recent.featured.post.postID : null).toBe('best');
    expect(recent.others.map((summary) => summary.post.postID)).toEqual(['newest', 'older']);
  });

  it('has nothing to feature before the first read', () => {
    expect(pickRecent([], 7)).toEqual({ featured: null, others: [] });
  });
});
