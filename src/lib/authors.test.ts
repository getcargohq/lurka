import { describe, expect, it } from 'vitest';
import type { PostCard, PostSummary } from '../types';
import { buildAuthorOverview, checkIsAuthorIndexable, listIndexableAuthors } from './authors';
import { buildPostSummary, getAt } from './testFixtures';

function buildRead(
  post: Partial<PostCard>,
  couldBuy: number,
  engaged: number,
  judgedAt = '2026-11-28T14:00:00.000Z'
): PostSummary {
  const summary = buildPostSummary(couldBuy, engaged);
  return { ...summary, post: { ...summary.post, ...post }, judgedAt };
}

const READS = [
  buildRead({ postID: '1001', authorHandle: 'acme' }, 4, 40, '2026-11-27T10:00:00.000Z'),
  buildRead(
    { postID: '1002', authorHandle: 'Acme', authorName: 'Acme Labs' },
    9,
    60,
    '2026-11-29T10:00:00.000Z'
  ),
  buildRead({ postID: '1003', authorHandle: 'acme' }, 0, 0, '2026-11-26T10:00:00.000Z'),
  buildRead({ postID: '1004', authorHandle: 'ledgerline' }, 2, 10)
];

describe('an author’s overview', () => {
  it('gathers every answered post by the author, whatever the case of the handle', () => {
    const author = buildAuthorOverview(READS, 'ACME');

    expect(author).not.toBeNull();
    if (author === null) return;
    expect(author.posts.map((entry) => entry.post.postID)).toEqual(['1002', '1001', '1003']);
    expect(author.engaged).toBe(100);
    expect(author.couldBuy).toBe(13);
    expect(author.indexablePostCount).toBe(2);
  });

  it('names and pictures the author from their newest answer', () => {
    const author = buildAuthorOverview(READS, 'acme');

    expect(author).not.toBeNull();
    if (author === null) return;
    expect(author.name).toBe('Acme Labs');
    expect(author.handle).toBe('Acme');
    expect(author.latest.post.postID).toBe('1002');
    expect(getAt(author.posts, 0).rank).toBe(1);
  });

  it('is null for an author Lurka never answered, and for posts that named no author', () => {
    const unnamed = [buildRead({ postID: '1005', authorHandle: '' }, 1, 5), ...READS];

    expect(buildAuthorOverview(unnamed, 'nobody')).toBeNull();
    expect(buildAuthorOverview(unnamed, '')).toBeNull();
    expect(listIndexableAuthors(unnamed).map((author) => author.handle)).toEqual(['Acme']);
  });

  it('is listed in search only from two posts someone engaged with', () => {
    const acme = buildAuthorOverview(READS, 'acme');
    const ledgerline = buildAuthorOverview(READS, 'ledgerline');

    expect(acme !== null && checkIsAuthorIndexable(acme)).toBe(true);
    expect(ledgerline !== null && checkIsAuthorIndexable(ledgerline)).toBe(false);
    expect(listIndexableAuthors(READS)).toEqual([
      { handle: 'Acme', judgedAt: '2026-11-29T10:00:00.000Z' }
    ]);
  });
});
