import 'server-only';
import { PEOPLE_CONFIG, PUBLIC_CONFIG } from '../../lib/lurkaConfig';
import { toSummary } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  PostAnalysis,
  PostCard,
  PostSummary,
  ReadFailure,
  ReadProgress,
  StoredPublicRun
} from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { isTestFixtures } from '../fixturesMode';
import { PostNotReadableError } from '../pipeline/postNotReadableError';
import { runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/resultStore';
import { recordAuthorPosts } from './authorPosts';
import { getPublicFixture, runFixtureRead } from './fixtures';
import { PUBLIC_INDEX_KEY, publicKey, publicPeopleKey, publicPreviousKey } from './publicKeys';
import type { PublicReader } from './publicReader.types';
import { describeRunError } from './runState';

/** How often a running read writes its progress. */
const PROGRESS_GAP_MILLISECONDS = 1000;

/** Who reads a post for a public answer: the hosted workspace, the test fixtures, or nobody. */
export function getPublicReader(): PublicReader | undefined {
  if (isTestFixtures() === true) {
    return (postID, hooks) => runFixtureRead(getPublicFixture(postID), hooks);
  }
  const api = buildHostedApi();
  if (api === undefined) return undefined;
  return (postID, hooks) =>
    runPipeline(api, postID, {
      sellsTo: null,
      shouldParaphrase: true,
      sortCap: PEOPLE_CONFIG.publicSortCap,
      sortMilliseconds: PEOPLE_CONFIG.sortMilliseconds,
      ...hooks
    });
}

/**
 * Ends a public read that failed. A refresh puts back the answer it was replacing, so a post
 * once answered never loses its answer; a first read says why it failed.
 */
export async function writeFailedRead(
  postID: string,
  failure: { reason: ReadFailure; message: string }
): Promise<void> {
  const store = getResultStore();
  const previous = await store.get<PostSummary>(publicPreviousKey(postID));
  if (previous !== null) {
    console.info(`Refreshing ${postID} failed (${failure.message}); kept its previous answer.`);
    await store.write<StoredPublicRun>(publicKey(postID), { status: 'done', result: previous });
    await store.remove(publicPreviousKey(postID));
    return;
  }
  await store.write<StoredPublicRun>(publicKey(postID), {
    status: 'failed',
    reason: failure.reason,
    message: failure.message,
    failedAt: new Date().toISOString()
  });
}

/**
 * Reads a post whose `running` record started at `startedAt`, and writes its progress, then
 * its answer or why it failed.
 */
export async function runPublicRead(
  read: PublicReader,
  postID: string,
  startedAt: string
): Promise<void> {
  const store = getResultStore();
  const key = publicKey(postID);
  const running: { post: PostCard | null; isFinished: boolean } = { post: null, isFinished: false };
  // A progress write still waiting must never land on top of the finished answer.
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (running.isFinished === true) return;
    void store.write<StoredPublicRun>(key, {
      status: 'running',
      startedAt,
      post: running.post,
      progress
    });
  }, PROGRESS_GAP_MILLISECONDS);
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
    const summary = toSummary(analysis);
    await store.write<StoredPublicRun>(key, { status: 'done', result: summary });
    await store.prepend(PUBLIC_INDEX_KEY, postID, PUBLIC_CONFIG.indexCap);
    await recordAuthorPosts(summary.post.authorHandle, [summary]);
    await store.remove(publicPreviousKey(postID));
  } catch (error) {
    running.isFinished = true;
    await writeFailedRead(postID, {
      reason: error instanceof PostNotReadableError ? 'notReadable' : 'failed',
      message: describeRunError(error)
    });
  }
}
