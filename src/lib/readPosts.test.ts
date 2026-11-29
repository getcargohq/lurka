import { describe, expect, it } from 'vitest';
import type { ReadPost } from '../types';
import { buildAnalysisFromRead, mergeReadPosts } from './readPosts';
import { buildPerson } from './testFixtures';

function buildEntry(postID: string, judgedAt: string, extra: Partial<ReadPost> = {}): ReadPost {
  return {
    post: {
      postID,
      text: `Post ${postID}`,
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 3,
      repostCount: 2,
      quoteCount: 1,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: ''
    },
    buyerCount: 1,
    peopleCount: 2,
    engagedCount: 40,
    sellsTo: 'a CRM for small agencies',
    judgedAt,
    ...extra
  };
}

describe('mergeReadPosts', () => {
  it('keeps the app entry for a post both hold and adds model-only posts, newest first', () => {
    const appPosts = [
      buildEntry('300', '2026-11-23T09:00:00.000Z'),
      buildEntry('100', '2026-11-21T09:00:00.000Z', { sellsTo: 'from the app' })
    ];
    const modelPosts = [
      buildEntry('100', '2026-11-24T09:00:00.000Z', { sellsTo: 'from the model' }),
      buildEntry('200', '2026-11-22T09:00:00.000Z'),
      buildEntry('400', '2026-11-20T09:00:00.000Z')
    ];

    const merged = mergeReadPosts(appPosts, modelPosts, [], 50);

    expect(merged.map((entry) => entry.post.postID)).toEqual(['300', '200', '100', '400']);
    expect(merged.find((entry) => entry.post.postID === '100')).toEqual(
      expect.objectContaining({ sellsTo: 'from the app' })
    );
  });

  it('stops at the limit', () => {
    const modelPosts = [
      buildEntry('200', '2026-11-22T09:00:00.000Z'),
      buildEntry('400', '2026-11-20T09:00:00.000Z')
    ];

    const merged = mergeReadPosts(
      [buildEntry('300', '2026-11-23T09:00:00.000Z')],
      modelPosts,
      [],
      2
    );

    expect(merged.map((entry) => entry.post.postID)).toEqual(['300', '200']);
  });

  it('leaves out a model post deleted after its read, and lists it again once read later', () => {
    const deletedPosts = [{ postID: '200', deletedAt: '2026-11-25T09:00:00.000Z' }];

    expect(
      mergeReadPosts([], [buildEntry('200', '2026-11-22T09:00:00.000Z')], deletedPosts, 50)
    ).toEqual([]);
    expect(
      mergeReadPosts([], [buildEntry('200', '2026-11-26T09:00:00.000Z')], deletedPosts, 50).map(
        (entry) => entry.post.postID
      )
    ).toEqual(['200']);
  });
});

describe('buildAnalysisFromRead', () => {
  it('rebuilds a finished read from the entry and its rows', () => {
    const people = [buildPerson('asker'), buildPerson('builder', { isBuyer: false })];

    expect(buildAnalysisFromRead(buildEntry('100', '2026-11-21T12:00:00.000Z'), people)).toEqual({
      post: buildEntry('100', '2026-11-21T12:00:00.000Z').post,
      counts: { reposts: 2, replies: 3, quotes: 1, engaged: 40, people: 2 },
      breakdown: { couldBuy: 1, creators: 0, engineers: 0, botsAndPromoters: 0, others: 1 },
      previews: [],
      sellsTo: 'a CRM for small agencies',
      judgedAt: '2026-11-21T12:00:00.000Z',
      people,
      creditsUsed: 0
    });
  });

  it('builds nothing when the read has no rows', () => {
    expect(buildAnalysisFromRead(buildEntry('100', '2026-11-21T12:00:00.000Z'), [])).toBeNull();
  });
});
