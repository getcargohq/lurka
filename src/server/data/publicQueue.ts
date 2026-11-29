import 'server-only';
import { after } from 'next/server';
import { publicConfig } from '../../lib/lurkaConfig';
import { planPublicRead } from '../../lib/reading';
import type { PublicQueueLine, StoredPublicRun } from '../../types';
import { getConcurrentReads, getDailyReadBudget } from '../cargo/settings';
import { parseQueue } from '../store/queueLane';
import { getResultStore } from '../store/resultStore';
import type { QueueLane } from '../store/resultStore.types';
import { dailyBucket, getUTCDay, publicKey, publicQueueKey, publicRunningKey } from './publicKeys';
import { getPublicReader, runPublicRead } from './publicReader';
import type { PublicReader } from './publicReader.types';

/**
 * Public reads run a few at a time in the hosted workspace, first come first served. There is
 * no worker: a read runs in `after()` of the request that started it, and the line moves when
 * a read finishes and on every status poll of a waiting or running post.
 */

function getLane(now: number): QueueLane {
  return { queue: publicQueueKey, running: publicRunningKey, budget: dailyBucket(getUTCDay(now)) };
}

/** Puts a post in line, once, and says its place from 1. */
export async function joinPublicQueue(postID: string): Promise<number> {
  const store = getResultStore();
  // The record first: a post marked queued but missing from the list is put back by a poll.
  await store.write<StoredPublicRun>(publicKey(postID), {
    status: 'queued',
    queuedAt: new Date().toISOString()
  });
  return store.enqueue(publicQueueKey, postID);
}

/** A post's place in line from 1, or null when it is not waiting. */
export async function getPublicQueuePlace(postID: string): Promise<number | null> {
  const queue = parseQueue(await getResultStore().read(publicQueueKey));
  const index = queue.indexOf(postID);
  return index !== -1 ? index + 1 : null;
}

/** Where a waiting post stands, and whether today's budget holds it back until tomorrow. */
export async function getPublicQueueLine(postID: string): Promise<PublicQueueLine> {
  const [place, used] = await Promise.all([
    getPublicQueuePlace(postID),
    getResultStore().count(dailyBucket(getUTCDay(Date.now())))
  ]);
  return { place: place !== null ? place : 1, isBudgetSpent: used >= getDailyReadBudget() };
}

/**
 * Starts the first post in line when a slot is free and today's budget allows, in `after()`.
 * Cheap when nothing can start: one store call. A post already answered is skipped.
 */
export async function drainPublicQueue(): Promise<void> {
  const read = getPublicReader();
  if (read === undefined) return;
  const store = getResultStore();
  const now = Date.now();
  const postID = await store.startNext(getLane(now), {
    concurrency: getConcurrentReads(),
    budgetCap: getDailyReadBudget(),
    staleBefore: now - publicConfig.staleRunMilliseconds,
    now
  });
  if (postID === null) return;
  const plan = planPublicRead(await store.read<StoredPublicRun>(publicKey(postID)), now);
  if (plan === 'answered' || plan === 'running') {
    await store.release(publicRunningKey, postID);
    await drainPublicQueue();
    return;
  }
  const startedAt = new Date(now).toISOString();
  // Running before the response goes out, so a poll never takes the post for a lost one.
  await store.write<StoredPublicRun>(publicKey(postID), {
    status: 'running',
    startedAt,
    post: null,
    progress: null
  });
  after(() => runAndPassOn(read, postID, startedAt, now));
}

async function runAndPassOn(
  read: PublicReader,
  postID: string,
  startedAt: string,
  requestStartedAt: number
): Promise<void> {
  try {
    await runPublicRead(read, postID, startedAt);
  } finally {
    await getResultStore().release(publicRunningKey, postID);
  }
  // Late in the request, the next read is left to the next poll, so it gets a full request.
  if (Date.now() - requestStartedAt < publicConfig.chainWithinMilliseconds) {
    await drainPublicQueue();
  }
}

export const diedTwiceMessage =
  'This post was too big to read here. Sign in with Cargo to check it in your own workspace.';

/**
 * Called on every status poll of a public post: puts back in line a waiting post the list lost
 * or a read whose instance died, then moves the line.
 */
export async function pollPublicQueue(postID: string): Promise<void> {
  const store = getResultStore();
  const stored = await store.read<StoredPublicRun>(publicKey(postID));
  const plan = planPublicRead(stored, Date.now());
  if (plan === 'answered' || stored === null || stored.status === 'failed') return;
  // A read whose instance died gets one more try: a post that kills it twice would otherwise
  // spend the hosted workspace's credits on every poll, forever.
  if (plan === 'start' && stored.status === 'running') {
    const mayRetry = await store.claim(`public-retry:${postID}`, publicConfig.staleRetries);
    if (mayRetry === false) {
      await store.write<StoredPublicRun>(publicKey(postID), {
        status: 'failed',
        reason: 'failed',
        message: diedTwiceMessage,
        failedAt: new Date().toISOString()
      });
      return;
    }
  }
  if (plan === 'start') await joinPublicQueue(postID);
  if (plan === 'queued' && (await getPublicQueuePlace(postID)) === null) {
    await store.enqueue(publicQueueKey, postID);
  }
  await drainPublicQueue();
}
