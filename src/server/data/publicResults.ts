import 'server-only';
import { after } from 'next/server';
import { toSummary } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type { PostAnalysis, PublicResult, ReadProgress, StoredPublicRun } from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { readPublicDailyCap } from '../cargo/settings';
import { isDemo } from '../mode';
import { runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/fileResultStore';
import { examplePostID, exampleSummary } from './demo/fixture';
import { canStartRun, describeRunError } from './runState';

export type PublicStart =
  | { outcome: 'started' }
  | { outcome: 'readAlready' }
  | { outcome: 'refused'; message: string };

export const hostedReaderOffMessage =
  'Public reads are off on this server. Sign in with Cargo to read the post in your own workspace.';

export const dailyCapMessage =
  'Today’s free public reads are used up. Sign in with Cargo to read it in your own workspace, or come back tomorrow.';

export const demoOnlyExampleMessage =
  'The demo has one post: Cargo’s own launch. Run the app with Cargo to read any post.';

function publicKey(postID: string): string {
  return `public:${postID}`;
}

/** The people behind a public summary: kept on the server, never sent to a signed-out browser. */
function publicPeopleKey(postID: string): string {
  return `public-people:${postID}`;
}

/** How often a running read writes its progress. */
const progressGapMilliseconds = 1000;

/** The judged people of a public read, for signing in to unlock without reading again. */
export function readPublicAnalysis(postID: string): Promise<PostAnalysis | null> {
  return getResultStore().read<PostAnalysis>(publicPeopleKey(postID));
}

function toPublicResult(run: StoredPublicRun | null): PublicResult {
  if (run === null) return { outcome: 'notRead' };
  if (run.status === 'running') {
    return { outcome: 'running', startedAt: run.startedAt, progress: run.progress };
  }
  if (run.status === 'failed') return { outcome: 'failed', message: run.message };
  return { outcome: 'done', summary: run.result };
}

export async function getPublicResult(postID: string): Promise<PublicResult> {
  if (isDemo() === true) {
    return postID === examplePostID
      ? { outcome: 'done', summary: exampleSummary }
      : { outcome: 'failed', message: demoOnlyExampleMessage };
  }
  return toPublicResult(await getResultStore().read<StoredPublicRun>(publicKey(postID)));
}

/**
 * Starts reading a post in the hosted workspace, after the response so the page can show
 * progress. Each post is read once and cached; new posts count against the daily cap.
 */
export async function startPublicRead(postID: string): Promise<PublicStart> {
  if (isDemo() === true) {
    return postID === examplePostID
      ? { outcome: 'readAlready' }
      : { outcome: 'refused', message: demoOnlyExampleMessage };
  }
  const store = getResultStore();
  const key = publicKey(postID);
  const existing = await store.read<StoredPublicRun>(key);
  if (existing !== null && existing.status === 'done') return { outcome: 'readAlready' };
  if (canStartRun(existing, Date.now()) === false) return { outcome: 'started' };
  const api = buildHostedApi();
  if (api === undefined) return { outcome: 'refused', message: hostedReaderOffMessage };
  const today = new Date().toISOString().slice(0, 10);
  if ((await store.claim(`public:${today}`, readPublicDailyCap())) === false) {
    return { outcome: 'refused', message: dailyCapMessage };
  }
  const startedAt = new Date().toISOString();
  await store.write<StoredPublicRun>(key, { status: 'running', startedAt, progress: null });
  let isFinished = false;
  // A progress write still waiting must never land on top of the finished result.
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (isFinished === true) return;
    void store.write<StoredPublicRun>(key, { status: 'running', startedAt, progress });
  }, progressGapMilliseconds);
  after(async () => {
    try {
      const analysis = await runPipeline(api, postID, {
        sellsTo: null,
        shouldEnrich: false,
        onProgress: writeProgress
      });
      isFinished = true;
      await store.write<PostAnalysis>(publicPeopleKey(postID), analysis);
      // The public record is the counts only: a public page never names anyone.
      await store.write<StoredPublicRun>(key, { status: 'done', result: toSummary(analysis) });
    } catch (error) {
      isFinished = true;
      await store.write<StoredPublicRun>(key, {
        status: 'failed',
        message: describeRunError(error),
        failedAt: new Date().toISOString()
      });
    }
  });
  return { outcome: 'started' };
}
