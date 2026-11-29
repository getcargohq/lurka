import 'server-only';
import { after, connection } from 'next/server';
import { pickRecent, rankPosts } from '../../lib/leaderboard';
import { peopleConfig, publicConfig } from '../../lib/lurkaConfig';
import { planRead, toPublicResult } from '../../lib/reading';
import { toSummary, withEngagedCount } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  Leaderboard,
  PostAnalysis,
  PostCard,
  PostSummary,
  PublicReadSource,
  PublicResult,
  ReadProgress,
  StoredPublicRun
} from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { getPublicDailyCap, getVisitorDailyCap } from '../cargo/settings';
import { isTestFixtures } from '../fixturesMode';
import { PostNotReadableError } from '../pipeline/pipeline.types';
import { runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/resultStore';
import { getVisitorKey } from '../visitor';
import { getPublicFixture, runFixtureRead } from './fixtures';
import { describeRunError } from './runState';

export type PublicStart =
  | { outcome: 'started' }
  | { outcome: 'answered' }
  | { outcome: 'refused'; message: string };

export const hostedReaderOffMessage =
  'Public checks are off on this server. Sign in with Cargo to check the post in your own workspace.';

export const dailyCapMessage =
  'Today’s free checks are used up. Sign in with Cargo to check it in your own workspace, or come back tomorrow.';

export const visitorCapMessage =
  'You have used today’s free checks. Sign in with Cargo to check more posts in your own workspace.';

/** How often a running read writes its progress. */
const progressGapMilliseconds = 1000;

const publicKey = (postID: string) => `public:${postID}`;

/** The sorted people behind a public answer: kept on the server, never sent to a browser. */
const publicPeopleKey = (postID: string) => `public-people:${postID}`;

const dailyBucket = (day: string) => `public:${day}`;

/** Every finished public read, newest first: the landing and the leaderboard list from it. */
export const publicIndexKey = 'public-index';

type PublicReader = (
  postID: string,
  hooks: { onProgress: (progress: ReadProgress) => void; onPost: (post: PostCard) => void }
) => Promise<PostAnalysis>;

/** Who reads a post for a public answer: the hosted workspace, the test fixtures, or nobody. */
function getPublicReader(): PublicReader | undefined {
  if (isTestFixtures() === true) {
    return (postID, hooks) => runFixtureRead(getPublicFixture(postID), hooks);
  }
  const api = buildHostedApi();
  if (api === undefined) return undefined;
  return (postID, hooks) =>
    runPipeline(api, postID, {
      sellsTo: null,
      shouldParaphrase: true,
      sortCap: peopleConfig.publicSortCap,
      ...hooks
    });
}

/** The sorted people of a public read, so signing in unlocks them without reading again. */
export async function getPublicAnalysis(postID: string): Promise<PostAnalysis | null> {
  const analysis = await getResultStore().read<PostAnalysis>(publicPeopleKey(postID));
  return analysis !== null ? withEngagedCount(analysis) : null;
}

/** The public answer for a post: not read yet, reading, could not read, or the counts. */
export async function getPublicResult(postID: string): Promise<PublicResult> {
  const result = toPublicResult(await getResultStore().read<StoredPublicRun>(publicKey(postID)));
  if (result.outcome === 'done') await ensureIndexed(postID);
  return result;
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

/** The finished public reads in the index, newest first, `limit` at most. Counts only. */
async function getIndexedSummaries(limit: number): Promise<PostSummary[]> {
  // Live reads: the page renders per request, never from a snapshot taken at build time.
  await connection();
  const store = getResultStore();
  const index = await store.read<string[]>(publicIndexKey);
  if (index === null) return [];
  const results = await Promise.all(
    index
      .slice(0, limit)
      .map(async (postID) => toPublicResult(await store.read<StoredPublicRun>(publicKey(postID))))
  );
  return results.flatMap((result) => (result.outcome === 'done' ? [result.summary] : []));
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
  const days = Array.from({ length: 7 }, (_, index) =>
    new Date(Date.now() - index * 86_400_000).toISOString().slice(0, 10)
  );
  const counts = await Promise.all(days.map((day) => store.count(dailyBucket(day))));
  return counts.reduce((sum, count) => sum + count, 0);
}

async function claimVisitorRead(day: string): Promise<boolean> {
  return getResultStore().claim(`visitor:${await getVisitorKey(day)}`, getVisitorDailyCap());
}

/**
 * Starts reading a post in the hosted workspace, after the response, so the page can show the
 * read as it goes. Each post is read once and cached; a new post counts against the daily cap
 * and, for a visitor, their own cap. The reply bot has its own caps, so it skips the visitor's.
 */
export async function startPublicRead(
  postID: string,
  source: PublicReadSource = 'visitor'
): Promise<PublicStart> {
  const store = getResultStore();
  const key = publicKey(postID);
  const plan = planRead(await store.read<StoredPublicRun>(key), Date.now());
  if (plan === 'answered') return { outcome: 'answered' };
  if (plan === 'running') return { outcome: 'started' };
  const read = getPublicReader();
  if (read === undefined) return { outcome: 'refused', message: hostedReaderOffMessage };
  const day = new Date().toISOString().slice(0, 10);
  if (source === 'visitor' && (await claimVisitorRead(day)) === false) {
    return { outcome: 'refused', message: visitorCapMessage };
  }
  if ((await store.claim(dailyBucket(day), getPublicDailyCap())) === false) {
    return { outcome: 'refused', message: dailyCapMessage };
  }
  const startedAt = new Date().toISOString();
  const running: { post: PostCard | null; isFinished: boolean } = { post: null, isFinished: false };
  await store.write<StoredPublicRun>(key, {
    status: 'running',
    startedAt,
    post: null,
    progress: null
  });
  // A progress write still waiting must never land on top of the finished answer.
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (running.isFinished === true) return;
    void store.write<StoredPublicRun>(key, {
      status: 'running',
      startedAt,
      post: running.post,
      progress
    });
  }, progressGapMilliseconds);
  after(async () => {
    try {
      const analysis = await read(postID, {
        onProgress: writeProgress,
        onPost: (post) => {
          running.post = post;
        }
      });
      running.isFinished = true;
      console.info(
        `Read ${postID} publicly: ${analysis.counts.people} people, ${analysis.breakdown.couldBuy} could buy, ${analysis.creditsUsed} credits.`
      );
      await store.write<PostAnalysis>(publicPeopleKey(postID), analysis);
      // The public record is counts and paraphrases only: a public page never names anyone.
      await store.write<StoredPublicRun>(key, { status: 'done', result: toSummary(analysis) });
      await store.prepend(publicIndexKey, postID, publicConfig.indexCap);
    } catch (error) {
      running.isFinished = true;
      await store.write<StoredPublicRun>(key, {
        status: 'failed',
        reason: error instanceof PostNotReadableError ? 'notReadable' : 'failed',
        message: describeRunError(error),
        failedAt: new Date().toISOString()
      });
    }
  });
  return { outcome: 'started' };
}
