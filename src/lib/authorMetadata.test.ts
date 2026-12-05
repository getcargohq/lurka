import { describe, expect, it } from 'vitest';
import type { AuthorOverview } from '../types';
import { buildAuthorMetadata } from './authorMetadata';
import { rankAllPosts } from './leaderboard';
import { buildPostSummary } from './testFixtures';

const AUTHOR_URL = '/by/x/acme';

function buildAuthor(overrides: Partial<AuthorOverview>): AuthorOverview {
  const latest = buildPostSummary(6, 34);
  return {
    handle: 'acme',
    name: 'Acme Labs',
    imageURL: '',
    posts: rankAllPosts([latest, latest, latest]),
    latest,
    engaged: 120,
    couldBuy: 14,
    indexablePostCount: 3,
    ...overrides
  };
}

describe('buildAuthorMetadata', () => {
  it('leads the title with the author’s name and says what the reads found', () => {
    const metadata = buildAuthorMetadata(buildAuthor({}), AUTHOR_URL);

    expect(metadata.title).toBe('Who could buy from Acme Labs’s posts on X');
    expect(metadata.description).toBe(
      'Acme Labs (@acme): 3 posts on X checked on Lurka. Of the 120 people who engaged, 14 could buy.'
    );
    expect(metadata.alternates).toEqual({ canonical: AUTHOR_URL });
    expect(metadata.robots).toBeUndefined();
  });

  it('cuts a long name so the title stays within 60 characters', () => {
    const metadata = buildAuthorMetadata(
      buildAuthor({ name: 'The Very Long Name Of A Company Example Group' }),
      AUTHOR_URL
    );

    expect(String(metadata.title).length).toBeLessThanOrEqual(60);
    expect(metadata.title).toMatch(/^Who could buy from The Very Long .*…’s posts$/);
  });

  it('keeps an author with one engaged post out of search, since it repeats that post', () => {
    const metadata = buildAuthorMetadata(buildAuthor({ indexablePostCount: 1 }), AUTHOR_URL);

    expect(metadata.robots).toEqual({ index: false, follow: true });
  });
});
