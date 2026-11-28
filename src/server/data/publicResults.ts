import 'server-only';
import { after } from 'next/server';
import { peopleConfig } from '../../lib/lurkaConfig';
import { planRead, toPublicResult } from '../../lib/reading';
import { toSummary, withEngagedCount } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  PostAnalysis,
  PostCard,
  PublicResult,
  ReadProgress,
  StoredPublicRun
} from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { getPublicDailyCap, getVisitorDailyCap } from '../cargo/settings';
import { isDemo } from '../mode';
import { PostNotReadableError } from '../pipeline/pipeline.types';
import { runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/fileResultStore';
import { getVisitorKey } from '../visitor';
import { checkIsDemoPost, demoOnlyMessage, getDemoPublicResult } from './demo';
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

/** The sorted people of a public read, so signing in unlocks them without reading again. */
export async function getPublicAnalysis(postID: string): Promise<PostAnalysis | null> {
  if (isDemo() === true) return null;
  const analysis = await getResultStore().read<PostAnalysis>(publicPeopleKey(postID));
  return analysis !== null ? withEngagedCount(analysis) : null;
}

/**
 * The public answer for a post. On demo data `demoStartedAt` replays the reading screen from
 * when the visitor pasted the link.
 */
export async function getPublicResult(
  postID: string,
  demoStartedAt: number | null
): Promise<PublicResult> {
  if (isDemo() === true) return getDemoPublicResult(postID, demoStartedAt, Date.now());
  return toPublicResult(await getResultStore().read<StoredPublicRun>(publicKey(postID)));
}

/** Posts checked publicly in the last seven days, or null on demo data where nobody checks. */
export async function getWeeklyCheckCount(): Promise<number | null> {
  if (isDemo() === true) return null;
  const store = getResultStore();
  const days = Array.from({ length: 7 }, (_, index) =>
    new Date(Date.now() - index * 86_400_000).toISOString().slice(0, 10)
  );
  const counts = await Promise.all(days.map((day) => store.count(dailyBucket(day))));
  return counts.reduce((sum, count) => sum + count, 0);
}

/**
 * Starts reading a post in the hosted workspace, after the response, so the page can show the
 * read as it goes. Each post is read once and cached; a new post counts against the daily cap
 * and the visitor's own cap.
 */
export async function startPublicRead(postID: string): Promise<PublicStart> {
  if (isDemo() === true) {
    return checkIsDemoPost(postID) === true
      ? { outcome: 'started' }
      : { outcome: 'refused', message: demoOnlyMessage };
  }
  const store = getResultStore();
  const key = publicKey(postID);
  const plan = planRead(await store.read<StoredPublicRun>(key), Date.now());
  if (plan === 'answered') return { outcome: 'answered' };
  if (plan === 'running') return { outcome: 'started' };
  const api = buildHostedApi();
  if (api === undefined) return { outcome: 'refused', message: hostedReaderOffMessage };
  const day = new Date().toISOString().slice(0, 10);
  if ((await store.claim(`visitor:${await getVisitorKey(day)}`, getVisitorDailyCap())) === false) {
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
      const analysis = await runPipeline(api, postID, {
        sellsTo: null,
        shouldParaphrase: true,
        sortCap: peopleConfig.publicSortCap,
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
