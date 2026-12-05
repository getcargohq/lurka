import type { AuthorOverview, PostSummary } from '../types';
import { getNewestSummary } from './board';
import { rankAllPosts } from './leaderboard';
import { PUBLIC_CONFIG } from './lurkaConfig';
import { normalizeHandle } from './records';
import { checkIsIndexable } from './resultMetadata';

/** Every answered post by one author, with their totals, or null when Lurka answered none. */
export function buildAuthorOverview(
  summaries: PostSummary[],
  handle: string
): AuthorOverview | null {
  const key = normalizeHandle(handle);
  if (key === '') return null;
  const theirs = summaries.filter((summary) => normalizeHandle(summary.post.authorHandle) === key);
  const latest = getNewestSummary(theirs);
  if (latest === null) return null;
  return {
    handle: latest.post.authorHandle,
    name: latest.post.authorName,
    imageURL: latest.post.authorImageURL,
    posts: rankAllPosts(theirs),
    latest,
    engaged: theirs.reduce((total, summary) => total + summary.counts.engaged, 0),
    couldBuy: theirs.reduce((total, summary) => total + summary.breakdown.couldBuy, 0),
    indexablePostCount: theirs.filter(checkIsIndexable).length
  };
}

/** Whether an author's page belongs in search results and the sitemap. */
export function checkIsAuthorIndexable(author: AuthorOverview): boolean {
  return author.indexablePostCount >= PUBLIC_CONFIG.authorIndexMinPosts;
}

/** The authors whose page is listed, with when their newest answer landed: the sitemap's. */
export function listIndexableAuthors(
  summaries: PostSummary[]
): { handle: string; judgedAt: string }[] {
  const keys = [
    ...new Set(summaries.map((summary) => normalizeHandle(summary.post.authorHandle)))
  ].filter((key) => key !== '');
  return keys.flatMap((key) => {
    const author = buildAuthorOverview(summaries, key);
    if (author === null || checkIsAuthorIndexable(author) === false) return [];
    return [{ handle: author.handle, judgedAt: author.latest.judgedAt }];
  });
}
