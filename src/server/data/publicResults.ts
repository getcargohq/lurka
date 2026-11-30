import 'server-only';
import { connection } from 'next/server';
import { pickRecent, rankPosts } from '../../lib/leaderboard';
import { publicConfig } from '../../lib/lurkaConfig';
import { checkIsRefreshable, planPublicRead, toPublicResult } from '../../lib/reading';
import { withEngagedCount } from '../../lib/summary';
import type {
  Leaderboard,
  PostAnalysis,
  PostSummary,
  PublicReadSource,
  PublicResult,
  PublicStart,
  StoredPublicRun
} from '../../types';
import { getVisitorDailyCap } from '../cargo/settings';
import { getResultStore } from '../store/resultStore';
import { getVisitorKey } from '../visitor';
import {
  getUTCDay,
  publicIndexKey,
  publicKey,
  publicPeopleKey,
  publicPreviousKey,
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

export const hostedReaderOffMessage =
  'Public checks are off on this server. Sign in with Cargo to check the post in your own workspace.';

export const visitorCapMessage =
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
  const index = await store.get<string[]>(publicIndexKey);
  if (index !== null && index.includes(postID) === true) return;
  await store.prepend(publicIndexKey, postID, publicConfig.indexCap);
}

/**
 * The landing and the leaderboard read every indexed answer. An instance keeps the last ones it
 * read with the index they came from, and reads them again only when the index changed, so a
 * busy page costs the store one small read per view. A finished answer never changes.
 */
const indexedCache: { key: string; summaries: PostSummary[] } = { key: '', summaries: [] };

async function getIndexedSummaries(limit: number): Promise<PostSummary[]> {
  // Live reads: the page renders per request, never from a snapshot taken at build time.
  await connection();
  const store = getResultStore();
  const index = await store.get<string[]>(publicIndexKey);
  if (index === null) return [];
  const postIDs = index.slice(0, publicConfig.indexCap);
  const key = postIDs.join(',');
  if (key !== indexedCache.key) {
    const results = await store.getMany<StoredPublicRun>(postIDs.map(publicKey));
    // A post being refreshed keeps its previous answer on the board until the new one lands.
    const refreshing = postIDs.filter((_postID, index) => {
      const result = results[index];
      return result !== null && result.status !== 'done';
    });
    const previous =
      refreshing.length > 0
        ? await store.getMany<PostSummary>(refreshing.map(publicPreviousKey))
        : [];
    indexedCache.summaries = postIDs.flatMap((postID, index) => {
      const result = results[index];
      if (result !== null && result.status === 'done') return [withEngagedCount(result.result)];
      const kept = previous[refreshing.indexOf(postID)];
      return kept !== undefined && kept !== null ? [withEngagedCount(kept)] : [];
    });
    indexedCache.key = key;
  }
  return indexedCache.summaries.slice(0, limit);
}

/** Every answered public post, newest first, with when it was answered: the sitemap's posts. */
export async function getAnsweredPublicPosts(): Promise<{ postID: string; judgedAt: string }[]> {
  const summaries = await getIndexedSummaries(publicConfig.indexCap);
  return summaries.map((summary) => ({
    postID: summary.post.postID,
    judgedAt: summary.judgedAt
  }));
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
    return { outcome: 'queued', place: await store.enqueue(publicQueueKey, postID) };
  }
  if (getPublicReader() === undefined) {
    return { outcome: 'refused', message: hostedReaderOffMessage };
  }
  if (source === 'visitor' && (await claimVisitorCheck()) === false) {
    return { outcome: 'refused', message: visitorCapMessage };
  }
  return startInLine(postID);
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
    return { outcome: 'refused', message: hostedReaderOffMessage };
  }
  if ((await claimVisitorCheck()) === false) {
    return { outcome: 'refused', message: visitorCapMessage };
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
