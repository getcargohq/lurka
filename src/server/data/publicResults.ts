import 'server-only';
import { connection } from 'next/server';
import { pickRecent, rankPosts } from '../../lib/leaderboard';
import { publicConfig } from '../../lib/lurkaConfig';
import { planPublicRead, toPublicResult } from '../../lib/reading';
import { withEngagedCount } from '../../lib/summary';
import type {
  Leaderboard,
  PostAnalysis,
  PostSummary,
  PublicReadSource,
  PublicResult,
  StoredPublicRun
} from '../../types';
import { getVisitorDailyCap } from '../cargo/settings';
import { getResultStore } from '../store/resultStore';
import { getVisitorKey } from '../visitor';
import {
  dailyBucket,
  getUTCDay,
  publicIndexKey,
  publicKey,
  publicPeopleKey,
  publicQueueKey
} from './publicKeys';
import {
  drainPublicQueue,
  getPublicQueueLine,
  getPublicQueuePlace,
  joinPublicQueue,
  pollPublicQueue
} from './publicQueue';
import { getPublicReader } from './publicReader';

export { getPublicQueuePlace };

export type PublicStart =
  | { outcome: 'started' }
  | { outcome: 'answered' }
  | { outcome: 'queued'; place: number }
  | { outcome: 'refused'; message: string };

export const hostedReaderOffMessage =
  'Public checks are off on this server. Sign in with Cargo to check the post in your own workspace.';

export const visitorCapMessage =
  'You have used today’s free checks. Sign in with Cargo to check more posts in your own workspace.';

/** The sorted people of a public read, so signing in unlocks them without reading again. */
export async function getPublicAnalysis(postID: string): Promise<PostAnalysis | null> {
  const analysis = await getResultStore().read<PostAnalysis>(publicPeopleKey(postID));
  return analysis !== null ? withEngagedCount(analysis) : null;
}

/** The public answer for a post: not read yet, waiting in line, reading, could not read, or the counts. */
export async function getPublicResult(postID: string): Promise<PublicResult> {
  const stored = await getResultStore().read<StoredPublicRun>(publicKey(postID));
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
  const index = await store.read<string[]>(publicIndexKey);
  if (index !== null && index.includes(postID) === true) return;
  await store.prepend(publicIndexKey, postID, publicConfig.indexCap);
}

/**
 * The landing and the leaderboard read every indexed answer; within an instance they share one
 * read for a few seconds, so a busy page costs the store one call per key batch, not per view.
 */
const indexCacheMilliseconds = 15_000;

const indexedCache: { summaries: PostSummary[] | null; at: number } = { summaries: null, at: 0 };

/** The finished public reads in the index, newest first, `limit` at most. Counts only. */
async function getIndexedSummaries(limit: number): Promise<PostSummary[]> {
  // Live reads: the page renders per request, never from a snapshot taken at build time.
  await connection();
  const now = Date.now();
  if (indexedCache.summaries !== null && now - indexedCache.at < indexCacheMilliseconds) {
    return indexedCache.summaries.slice(0, limit);
  }
  const store = getResultStore();
  const index = await store.read<string[]>(publicIndexKey);
  if (index === null) return [];
  const results = await store.readMany<StoredPublicRun>(
    index.slice(0, publicConfig.indexCap).map(publicKey)
  );
  const summaries = results.flatMap((result) =>
    result !== null && result.status === 'done' ? [withEngagedCount(result.result)] : []
  );
  indexedCache.summaries = summaries;
  indexedCache.at = now;
  return summaries.slice(0, limit);
}

/** The landing's proof: the read with the most people who could buy among the latest, and the rest. */
export async function getRecentPublicReads(): Promise<{
  featured: PostSummary | null;
  others: PostSummary[];
}> {
  return pickRecent(await getIndexedSummaries(publicConfig.indexCap), publicConfig.recentCount);
}

/** This week's public reads, ranked by people who could buy. */
export async function getWeeklyLeaderboard(now: number): Promise<Leaderboard> {
  return rankPosts(
    await getIndexedSummaries(publicConfig.indexCap),
    now,
    publicConfig.leaderboardSize
  );
}

/** Posts checked publicly in the last seven days. */
export async function getWeeklyCheckCount(): Promise<number> {
  await connection();
  const store = getResultStore();
  const days = Array.from({ length: 7 }, (_, index) => getUTCDay(Date.now() - index * 86_400_000));
  const counts = await Promise.all(days.map((day) => store.count(dailyBucket(day))));
  return counts.reduce((sum, count) => sum + count, 0);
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
  const plan = planPublicRead(await store.read<StoredPublicRun>(publicKey(postID)), Date.now());
  if (plan === 'answered') return { outcome: 'answered' };
  if (plan === 'running') return { outcome: 'started' };
  if (plan === 'queued') {
    return { outcome: 'queued', place: await store.enqueue(publicQueueKey, postID) };
  }
  if (getPublicReader() === undefined) {
    return { outcome: 'refused', message: hostedReaderOffMessage };
  }
  if (source === 'visitor') {
    const day = getUTCDay(Date.now());
    const visitor = `visitor:${await getVisitorKey(day)}`;
    if ((await store.claim(visitor, getVisitorDailyCap())) === false) {
      return { outcome: 'refused', message: visitorCapMessage };
    }
  }
  await joinPublicQueue(postID);
  await drainPublicQueue();
  const place = await getPublicQueuePlace(postID);
  return place !== null ? { outcome: 'queued', place } : { outcome: 'started' };
}
