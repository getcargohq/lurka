import 'server-only';
import { unstable_cache } from 'next/cache';
import { connection } from 'next/server';
import { cache } from 'react';
import { buildAuthorOverview, listIndexableAuthors } from '../../lib/authors';
import { getNewestSummary } from '../../lib/board';
import { pickRecent, rankPosts, rankProofPosts } from '../../lib/leaderboard';
import { PUBLIC_CONFIG } from '../../lib/lurkaConfig';
import { checkIsRefreshable, planPublicRead, toPublicResult } from '../../lib/reading';
import { normalizeHandle } from '../../lib/records';
import { checkIsIndexable } from '../../lib/resultMetadata';
import { buildAuthorPath } from '../../lib/routes';
import { withEngagedCount } from '../../lib/summary';
import type {
  AuthorLink,
  AuthorOverview,
  Leaderboard,
  PostAnalysis,
  PostSummary,
  PublicReadSource,
  PublicResult,
  PublicStart,
  RankedPost,
  StoredPublicRun
} from '../../types';
import { getDailyReadBudget, getVisitorDailyCap } from '../cargo/settings';
import { isTestFixtures } from '../fixturesMode';
import { getResultStore } from '../store/resultStore';
import { getVisitorKey } from '../visitor';
import {
  getAuthorPostIDs,
  getAuthorSummaries,
  getListedAuthorHandles,
  recordAuthorPosts
} from './authorPosts';
import {
  dailyBucket,
  getUTCDay,
  PUBLIC_INDEX_KEY,
  PUBLIC_QUEUE_KEY,
  publicKey,
  publicPeopleKey,
  publicPreviousKey
} from './publicKeys';
import {
  drainPublicQueue,
  getPublicQueueLine,
  getPublicQueuePlace,
  joinPublicQueue,
  pollPublicQueue
} from './publicQueue';
import { getPublicReader } from './publicReader';
import { getPublicSummaries } from './publicSummaries';

export { getPublicQueuePlace };

const HOSTED_READER_OFF_MESSAGE =
  'Public checks are off on this server. Sign in with Cargo to check the post in your own workspace.';

export const VISITOR_CAP_MESSAGE =
  'You have used today’s free checks. Sign in with Cargo to check more posts in your own workspace.';

/** The sorted people of a public read, so signing in unlocks them without reading again. */
export async function getPublicAnalysis(postID: string): Promise<PostAnalysis | null> {
  const analysis = await getResultStore().get<PostAnalysis>(publicPeopleKey(postID));
  return analysis !== null ? withEngagedCount(analysis) : null;
}

/** The public answer for a post: not read yet, waiting in line, reading, could not read, or the counts. */
export async function getPublicResult(postID: string): Promise<PublicResult> {
  const stored = await getResultStore().get<StoredPublicRun>(publicKey(postID));
  if (stored !== null && stored.status === 'queued') {
    return { outcome: 'queued', ...(await getPublicQueueLine(postID)) };
  }
  const result = toPublicResult(stored);
  if (result.outcome === 'done') await ensureIndexed(postID);
  return result;
}

/**
 * The answer a status poll shows. A post waiting or being read first moves the line, so polls
 * are what start queued reads, and a read whose instance died goes back in line.
 */
export async function pollPublicResult(postID: string): Promise<PublicResult> {
  await pollPublicQueue(postID);
  return getPublicResult(postID);
}

/**
 * Adds a finished read the index does not know yet: a read from before the index existed, or
 * one a store migration carried over. Reads that finish now are indexed as they finish.
 */
async function ensureIndexed(postID: string): Promise<void> {
  const store = getResultStore();
  const index = await store.get<string[]>(PUBLIC_INDEX_KEY);
  if (index !== null && index.includes(postID) === true) return;
  await store.prepend(PUBLIC_INDEX_KEY, postID, PUBLIC_CONFIG.indexCap);
}

/**
 * The landing and the leaderboard read every indexed answer. An instance keeps the last ones it
 * read with the index they came from, and reads them again only when the index changed, so a
 * busy page costs the store one small read per view. A finished answer never changes.
 */
const INDEXED_CACHE: { key: string; summaries: PostSummary[] } = { key: '', summaries: [] };

async function getIndexedSummaries(limit: number): Promise<PostSummary[]> {
  // Live reads: the page renders per request, never from a snapshot taken at build time.
  await connection();
  return getSummariesFromIndex(limit);
}

async function getSummariesFromIndex(limit: number): Promise<PostSummary[]> {
  const store = getResultStore();
  const index = await store.get<string[]>(PUBLIC_INDEX_KEY);
  if (index === null) return [];
  const postIDs = index.slice(0, PUBLIC_CONFIG.indexCap);
  const key = postIDs.join(',');
  if (key !== INDEXED_CACHE.key) {
    INDEXED_CACHE.summaries = await getPublicSummaries(postIDs);
    INDEXED_CACHE.key = key;
  }
  return INDEXED_CACHE.summaries.slice(0, limit);
}

/**
 * Every answered public post someone engaged with, newest first, with when it was answered: the
 * sitemap's posts. An empty answer stays out, as its page stays out of search results.
 */
export async function getIndexablePublicPosts(): Promise<{ postID: string; judgedAt: string }[]> {
  const summaries = await getIndexedSummaries(PUBLIC_CONFIG.indexCap);
  return summaries.filter(checkIsIndexable).map((summary) => ({
    postID: summary.post.postID,
    judgedAt: summary.judgedAt
  }));
}

/**
 * Every answered public post by one author: their own list, plus any of their posts in the public
 * index the list does not have yet (reads from before the lists existed), which it then keeps.
 */
export const getAuthorOverview = cache(async (handle: string): Promise<AuthorOverview | null> => {
  const key = normalizeHandle(handle);
  if (key === '') return null;
  const [stored, indexed] = await Promise.all([
    getAuthorSummaries(key),
    getIndexedSummaries(PUBLIC_CONFIG.indexCap)
  ]);
  const storedIDs = new Set(stored.map((summary) => summary.post.postID));
  const missing = indexed.filter(
    (summary) =>
      normalizeHandle(summary.post.authorHandle) === key &&
      storedIDs.has(summary.post.postID) === false
  );
  await recordAuthorPosts(key, missing);
  return buildAuthorOverview([...missing, ...stored], key);
});

/**
 * The link from a result page to its author's page, when Lurka answered more than that post. It
 * counts ids only, so the busiest page reads one small list beyond the index it already reads.
 */
export async function getAuthorLink(handle: string): Promise<AuthorLink | null> {
  const key = normalizeHandle(handle);
  if (key === '') return null;
  const [stored, indexed] = await Promise.all([
    getAuthorPostIDs(key),
    getIndexedSummaries(PUBLIC_CONFIG.indexCap)
  ]);
  const fromIndex = indexed
    .filter((summary) => normalizeHandle(summary.post.authorHandle) === key)
    .map((summary) => summary.post.postID);
  const postCount = new Set([...stored, ...fromIndex]).size;
  return postCount >= 2 ? { path: buildAuthorPath(key), postCount } : null;
}

/**
 * The authors whose page is listed in search: those the public index shows qualify, with their
 * newest answer, then those only the sitemap's list still has.
 */
export async function getIndexableAuthors(): Promise<
  { handle: string; judgedAt: string | null }[]
> {
  const [listed, indexed] = await Promise.all([
    getListedAuthorHandles(),
    getIndexedSummaries(PUBLIC_CONFIG.indexCap)
  ]);
  const fromIndex = listIndexableAuthors(indexed);
  const known = new Set(fromIndex.map((author) => normalizeHandle(author.handle)));
  return [
    ...fromIndex,
    ...listed
      .filter((handle) => known.has(handle) === false)
      .map((handle) => ({ handle, judgedAt: null }))
  ];
}

/**
 * What the landing and the leaderboard show, from one read of the index: the latest reads (the
 * one with the most people who could buy featured, then the rest) and this week's board. The
 * hosted workspace's meta shares one Cargo API limit with the public checks, so one read serves
 * every visitor of every instance for a while and a crowd on the landing costs nothing more. A
 * failed read is not kept: the next view tries again.
 */
const getCachedOverview = unstable_cache(
  async () => buildOverview(await getSummariesFromIndex(PUBLIC_CONFIG.indexCap), Date.now()),
  ['public-overview'],
  { revalidate: PUBLIC_CONFIG.overviewCacheSeconds }
);

export async function getPublicOverview() {
  // Live reads: the page renders per request, never from a snapshot taken at build time.
  await connection();
  // The end-to-end run checks that an answer reaches the landing as soon as it is read.
  if (isTestFixtures() === true) {
    return buildOverview(await getSummariesFromIndex(PUBLIC_CONFIG.indexCap), Date.now());
  }
  return getCachedOverview();
}

/**
 * The landing with no answers, for when the store cannot be read: the explainer falls back to
 * its example post, so the page still loads and the paste box still works.
 */
export function getPublicOverviewFallback(now: number) {
  return buildOverview([], now);
}

function buildOverview(
  summaries: PostSummary[],
  now: number
): { featured: PostSummary | null; others: PostSummary[]; board: Leaderboard } {
  return {
    ...pickRecent(summaries, PUBLIC_CONFIG.recentCount),
    board: rankPosts(summaries, now, PUBLIC_CONFIG.leaderboardSize)
  };
}

/**
 * What a guide page shows as proof, from the same read of the index: the answered posts with the
 * most people who could buy, whatever the week, and the newest check.
 */
export async function getPublicProof(
  count: number
): Promise<{ posts: RankedPost[]; latest: PostSummary | null }> {
  const summaries = await getIndexedSummaries(PUBLIC_CONFIG.indexCap);
  return { posts: rankProofPosts(summaries, count), latest: getNewestSummary(summaries) };
}

/**
 * Asks for a public read of a post. Each post is read once and kept. A new post never meets a
 * refusal for being one too many: it joins the line, starts when one of the hosted workspace's
 * slots and the day's read budget allow, and its page shows its place meanwhile. A visitor
 * still has a daily cap of new posts; the reply bot (`source: 'bot'`) has none.
 */
export async function startPublicRead(
  postID: string,
  source: PublicReadSource = 'visitor'
): Promise<PublicStart> {
  const store = getResultStore();
  const plan = planPublicRead(await store.get<StoredPublicRun>(publicKey(postID)), Date.now());
  if (plan === 'answered') return { outcome: 'answered' };
  if (plan === 'running') return { outcome: 'started' };
  if (plan === 'queued') {
    return { outcome: 'queued', place: await store.enqueue(PUBLIC_QUEUE_KEY, postID) };
  }
  if (getPublicReader() === undefined) {
    return { outcome: 'refused', message: HOSTED_READER_OFF_MESSAGE };
  }
  if (source === 'visitor' && (await claimVisitorCheck()) === false) {
    return { outcome: 'refused', message: VISITOR_CAP_MESSAGE };
  }
  return startInLine(postID);
}

/**
 * Reads the public line can still start today under PUBLIC_DAILY_READ_BUDGET, after the posts
 * already waiting in it. Seed reads start only while this is above zero, so they never push
 * visitors' posts into the next day.
 */
export async function getPublicReadsLeft(): Promise<number> {
  const store = getResultStore();
  const used = await store.count(dailyBucket(getUTCDay(Date.now())));
  const queue = await store.get<string[]>(PUBLIC_QUEUE_KEY);
  return getDailyReadBudget() - used - (queue !== null ? queue.length : 0);
}

/**
 * Reads an answered post again, once its answer is older than `publicConfig.refreshAfterHours`.
 * It counts as a new check of the visitor's day and waits in the same line. The answer it
 * replaces stays on the leaderboard until the new one lands, and comes back if the read fails.
 * A refresh already under way is joined, never started twice.
 */
export async function refreshPublicRead(postID: string): Promise<PublicStart> {
  const store = getResultStore();
  const stored = await store.get<StoredPublicRun>(publicKey(postID));
  if (stored === null || stored.status !== 'done') return startPublicRead(postID);
  if (checkIsRefreshable(stored.result.judgedAt, Date.now()) === false) {
    return { outcome: 'answered' };
  }
  if (getPublicReader() === undefined) {
    return { outcome: 'refused', message: HOSTED_READER_OFF_MESSAGE };
  }
  if ((await claimVisitorCheck()) === false) {
    return { outcome: 'refused', message: VISITOR_CAP_MESSAGE };
  }
  await store.write<PostSummary>(publicPreviousKey(postID), stored.result);
  return startInLine(postID);
}

/** Counts one check of the visitor's day, and says whether it stayed within the daily cap. */
async function claimVisitorCheck(): Promise<boolean> {
  const day = getUTCDay(Date.now());
  return getResultStore().claim(`visitor:${await getVisitorKey(day)}`, getVisitorDailyCap());
}

async function startInLine(postID: string): Promise<PublicStart> {
  await joinPublicQueue(postID);
  await drainPublicQueue();
  const place = await getPublicQueuePlace(postID);
  return place !== null ? { outcome: 'queued', place } : { outcome: 'started' };
}
