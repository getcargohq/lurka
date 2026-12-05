/** Where public reads live in the result store. */

export const publicKey = (postID: string) => `public:${postID}`;

/** The sorted people behind a public answer: kept on the server, never sent to a browser. */
export const publicPeopleKey = (postID: string) => `public-people:${postID}`;

/**
 * The answer a refresh replaces, kept until the new read finishes: the leaderboard keeps
 * showing it meanwhile, and a failed refresh puts it back.
 */
export const publicPreviousKey = (postID: string) => `public-previous:${postID}`;

/** The claim bucket of reads started on a UTC day: the day's budget, and the landing's count. */
export const dailyBucket = (day: string) => `public:${day}`;

/** Every finished public read, newest first: the landing and the leaderboard list from it. */
export const PUBLIC_INDEX_KEY = 'public-index';

/**
 * One author's finished public reads, newest first, by the handle as `normalizeHandle` gives it:
 * their page lists from it, so a post stays on it after it leaves the public index.
 */
export const authorPostsKey = (handle: string) => `public-author:${handle}`;

/** The authors whose page is listed in search, newest read first: the sitemap lists from it. */
export const PUBLIC_AUTHORS_KEY = 'public-authors';

/** The posts waiting for a slot, first in line first. */
export const PUBLIC_QUEUE_KEY = 'public-queue';

/** The posts being read now, each with when it started. */
export const PUBLIC_RUNNING_KEY = 'public-running';

/** `2026-12-03`: the UTC day of `now`, as the daily buckets name it. */
export function getUTCDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}
