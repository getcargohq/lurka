import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../types';
import { buildExplainerRound, EXPLAINER_ROUND_SIZE } from './explainer';

function buildSummary(couldBuy: number, previewCount: number): PostSummary {
  return {
    post: {
      postID: '2126610226443129192',
      text: 'A post',
      createdAt: '2026-11-27T12:00:00.000Z',
      viewCount: 900,
      replyCount: 30,
      repostCount: 3,
      quoteCount: 1,
      authorHandle: 'user',
      authorName: 'User',
      authorImageURL: ''
    },
    counts: { reposts: 3, replies: 30, quotes: 1, engaged: 34, people: 34 },
    breakdown: { couldBuy, creators: 10, engineers: 8, botsAndPromoters: 2, others: 14 - couldBuy },
    previews: Array.from({ length: previewCount }, (_, index) => ({
      role: `Role ${index}`,
      kind: 'reply' as const,
      said: `Said ${index}`
    })),
    sellsTo: 'a CRM',
    judgedAt: '2026-11-27T12:00:00.000Z'
  };
}

describe('buildExplainerRound', () => {
  it('walks nine people, the buyers carrying the real paraphrases and never a name', () => {
    const round = buildExplainerRound(buildSummary(5, 4));
    expect(round).toHaveLength(EXPLAINER_ROUND_SIZE);
    const buyers = round.filter((person) => person.isBuyer === true);
    expect(buyers.map((person) => person.said)).toEqual([
      'Role 0. Said 0',
      'Role 1. Said 1',
      'Role 2. Said 2'
    ]);
    expect(round.findIndex((person) => person.isBuyer === true)).toBe(1);
    expect(
      round
        .filter((person) => person.isBuyer === false)
        .every((person) => person.verdict !== 'could buy')
    ).toBe(true);
  });

  it('shows no buyer when the answer has no paraphrase to show', () => {
    expect(buildExplainerRound(buildSummary(3, 0)).some((person) => person.isBuyer === true)).toBe(
      false
    );
  });

  it('never shows more buyers than the answer found', () => {
    expect(
      buildExplainerRound(buildSummary(1, 4)).filter((person) => person.isBuyer === true)
    ).toHaveLength(1);
  });

  it('is the same round every time for the same post', () => {
    expect(buildExplainerRound(buildSummary(5, 4))).toEqual(
      buildExplainerRound(buildSummary(5, 4))
    );
  });

  it('calls LinkedIn engagement comments and reactions, never replies or reposts', () => {
    const summary = buildSummary(0, 0);
    const linkedIn = { ...summary, post: { ...summary.post, postID: 'li-7531920733443121152' } };
    const kinds = new Set(buildExplainerRound(linkedIn).map((person) => person.kind));
    expect([...kinds].every((kind) => kind === 'comment' || kind === 'reaction')).toBe(true);
  });
});
