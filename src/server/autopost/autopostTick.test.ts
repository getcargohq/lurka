import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autopostLimits, autopostNow, buildLaunch } from '../../lib/autopostFixtures';
import { buildBotSummary } from '../../lib/botFixtures';
import type {
  AutopostLimits,
  AutopostXClient,
  LaunchCandidate,
  PublicResult,
  QuotePostRequest
} from '../../types';
import { createFileResultStore } from '../store/fileResultStore';
import type { ResultStore } from '../store/resultStore.types';
import { autopostPendingKey, dayReadsKey, postReadBucket } from './autopostKeys';
import { runAutopostTick } from './autopostTick';

const minute = 60_000;
const hour = 60 * minute;

const folders: string[] = [];

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

/** What autopost logged as it went, in order. */
function getLoggedLines(): string[] {
  return vi.mocked(console.info).mock.calls.map(([line]) => String(line));
}

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(folders.map((folder) => rm(folder, { recursive: true, force: true })));
  folders.length = 0;
});

async function createStore(): Promise<ResultStore> {
  const folder = await mkdtemp(join(tmpdir(), 'lurka-autopost-'));
  folders.push(folder);
  return createFileResultStore(folder);
}

/** X as autopost sees it: one page of search results, or a refusal, and the posts made. */
function createFakeX(candidates: LaunchCandidate[], failure: string | null = null) {
  const posted: QuotePostRequest[] = [];
  const searches: string[] = [];
  const client: AutopostXClient = {
    searchRecent: async (request) => {
      searches.push(request.query);
      if (failure !== null) throw new Error(failure);
      return { candidates, nextToken: null };
    },
    post: async (request) => {
      posted.push(request);
      return { postID: `post-${posted.length}` };
    }
  };
  return { client, posted, searches };
}

/** Public reads the test finishes by hand. */
function createReads() {
  const started: string[] = [];
  const results = new Map<string, PublicResult>();
  return {
    started,
    startRead: async (postID: string) => {
      started.push(postID);
      return { outcome: 'started' as const };
    },
    getResult: async (postID: string): Promise<PublicResult> => {
      const result = results.get(postID);
      return result !== undefined
        ? result
        : { outcome: 'running', startedAt: '', post: null, progress: null };
    },
    finish: (postID: string, couldBuy: number, engaged: number) => {
      results.set(postID, { outcome: 'done', summary: buildBotSummary(couldBuy, engaged) });
    },
    fail: (postID: string) => {
      results.set(postID, { outcome: 'failed', reason: 'failed', message: 'X timed out' });
    }
  };
}

function buildDependencies(
  store: ResultStore,
  fakeX: ReturnType<typeof createFakeX>,
  reads: ReturnType<typeof createReads>,
  now: number,
  options: {
    isDryRun?: boolean;
    limits?: AutopostLimits;
    checkLaunches?: (candidates: LaunchCandidate[]) => Promise<string[]>;
  } = {}
) {
  return {
    client: fakeX.client,
    store,
    account: { userID: '900', handle: 'lurka' },
    limits: options.limits !== undefined ? options.limits : autopostLimits,
    isDryRun: options.isDryRun === true,
    checkLaunches:
      options.checkLaunches !== undefined
        ? options.checkLaunches
        : async (candidates: LaunchCandidate[]) => candidates.map(({ postID }) => postID),
    startRead: reads.startRead,
    getResult: reads.getResult,
    getAnswerURL: (postID: string) => `https://lurka.example/p/${postID}`,
    now
  };
}

/** Launches by different authors, best first. */
function buildLaunches(count: number): LaunchCandidate[] {
  return Array.from({ length: count }, (_, index) => {
    const launch = buildLaunch();
    if (launch.author === null) throw new Error('The fixture launch has an author.');
    return {
      ...launch,
      postID: String(3000 + index),
      replyCount: 100 - index,
      author: { ...launch.author, userID: String(80 + index), handle: `maker${index}` }
    };
  });
}

describe('autopost discovery', () => {
  it('searches once a day and starts reads of the best launches, up to the day’s cap', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(7));
    const reads = createReads();

    const first = await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + minute));

    expect(first).toMatchObject({
      outcome: 'ticked',
      discovery: { searched: 7, readsStarted: 5 }
    });
    expect(reads.started).toEqual(['3000', '3001', '3002', '3003', '3004']);
    expect(fakeX.searches).toHaveLength(1);
    expect(await store.get(autopostPendingKey)).toHaveLength(5);
    expect(await store.get(dayReadsKey('2026-11-28'))).toHaveLength(5);
  });

  it('reads only the launches the launch check keeps, and logs each verdict', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(4));
    const reads = createReads();
    const checked: string[][] = [];
    const dependencies = buildDependencies(store, fakeX, reads, autopostNow, {
      checkLaunches: async (candidates) => {
        checked.push(candidates.map(({ postID }) => postID));
        return ['3001', '3003'];
      }
    });

    const report = await runAutopostTick(dependencies);

    expect(checked).toEqual([['3000', '3001', '3002', '3003']]);
    expect(reads.started).toEqual(['3001', '3003']);
    expect(report).toMatchObject({ discovery: { skipped: { notLaunch: 2 } } });
    expect(getLoggedLines().filter((line) => line.includes('launch check dropped'))).toHaveLength(
      2
    );
  });

  it('reads nothing, and tries again the next hour, when the launch check fails', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(3));
    const reads = createReads();
    const failing = async (): Promise<string[]> => {
      throw new Error('The model timed out');
    };

    const first = await runAutopostTick(
      buildDependencies(store, fakeX, reads, autopostNow, { checkLaunches: failing })
    );
    await runAutopostTick(
      buildDependencies(store, fakeX, reads, autopostNow + minute, { checkLaunches: failing })
    );
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + hour));

    expect(first).toMatchObject({ discovery: null, discoveryFailure: 'The model timed out' });
    expect(fakeX.searches).toHaveLength(2);
    expect(reads.started).toEqual(['3000', '3001', '3002']);
  });

  it('does not search before the discover hour', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(2));

    await runAutopostTick(buildDependencies(store, fakeX, createReads(), autopostNow - 3 * hour));

    expect(fakeX.searches).toEqual([]);
  });

  it('reads a post only once, even when it is found again', async () => {
    const store = await createStore();
    await store.claim(postReadBucket('3000'), 1);
    const reads = createReads();

    const report = await runAutopostTick(
      buildDependencies(store, createFakeX(buildLaunches(2)), reads, autopostNow)
    );

    expect(reads.started).toEqual(['3001']);
    expect(report).toMatchObject({ discovery: { skipped: { alreadySeen: 1 } } });
  });

  it('tries a refused search again the next hour, not every minute', async () => {
    const store = await createStore();
    const fakeX = createFakeX([], 'X answered HTTP 403: client-not-enrolled');
    const reads = createReads();

    const first = await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + minute));
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + hour));

    expect(first).toMatchObject({
      discovery: null,
      discoveryFailure: 'X answered HTTP 403: client-not-enrolled'
    });
    expect(fakeX.searches).toHaveLength(2);
    expect(reads.started).toEqual([]);
  });
});

describe('autopost quote posts', () => {
  it('quotes a finished read with its counts, one per hour, three a day, tagging nobody', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(5));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    for (const postID of reads.started) reads.finish(postID, 37, 1240);

    const ticks = [minute, 2 * minute, hour + minute, 2 * hour + minute, 3 * hour + minute];
    for (const offset of ticks) {
      await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + offset));
    }

    expect(fakeX.posted.map((post) => post.quotePostID)).toEqual(['3000', '3001', '3002']);
    for (const post of fakeX.posted) {
      expect(post.text).toContain('37');
      expect(post.text).toContain('https://lurka.example/p/');
      expect(post.text).not.toContain('@');
    }
    expect(new Set(fakeX.posted.map((post) => post.text.split(' https')[0])).size).toBe(3);
  });

  it('skips reads with no buyers and reads that failed', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(3));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    reads.finish('3000', 0, 500);
    reads.fail('3001');
    reads.finish('3002', 4, 90);

    const report = await runAutopostTick(
      buildDependencies(store, fakeX, reads, autopostNow + minute)
    );

    expect(report).toMatchObject({ posted: 1, dropped: 2 });
    expect(fakeX.posted.map((post) => post.quotePostID)).toEqual(['3002']);
    expect(await store.get(autopostPendingKey)).toEqual([]);
  });

  it('waits for the post hour before quoting', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();
    const early = autopostNow - hour;
    await runAutopostTick(buildDependencies(store, fakeX, reads, early));
    reads.finish('3000', 3, 60);

    await runAutopostTick(buildDependencies(store, fakeX, reads, early + minute));
    expect(fakeX.posted).toEqual([]);

    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + minute));
    expect(fakeX.posted.map((post) => post.quotePostID)).toEqual(['3000']);
  });

  it('never posts a launch twice, even when its pending entry comes back', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    const pending = await store.get(autopostPendingKey);
    reads.finish('3000', 3, 60);
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + minute));

    // A retry that lost the write of the pending list sees the launch again the next hour.
    await store.write(autopostPendingKey, pending);
    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow + hour + minute));

    expect(fakeX.posted).toHaveLength(1);
  });

  it('answers busy to a second tick in the same minute', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();

    await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));
    const second = await runAutopostTick(buildDependencies(store, fakeX, reads, autopostNow));

    expect(second).toEqual({ outcome: 'busy' });
  });
});

describe('an autopost dry run', () => {
  it('logs the launches it would read and starts no read', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(2));
    const reads = createReads();
    const dependencies = buildDependencies(store, fakeX, reads, autopostNow, { isDryRun: true });

    const report = await runAutopostTick(dependencies);

    expect(report).toMatchObject({ isDryRun: true, discovery: { picked: ['3000', '3001'] } });
    expect(reads.started).toEqual([]);
    expect(fakeX.posted).toEqual([]);
    expect(await store.get(autopostPendingKey)).toBeNull();
    expect(getLoggedLines().filter((line) => line.includes('would read'))).toEqual([
      expect.stringContaining('would read 3000'),
      expect.stringContaining('would read 3001')
    ]);
  });
});

describe('the autopost digest', () => {
  it('posts yesterday’s reads with buyers once, quoting nothing', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    await store.prepend(dayReadsKey('2026-11-27'), '3000', 20);
    await store.prepend(dayReadsKey('2026-11-27'), '3001', 20);
    reads.finish('3000', 12, 400);
    reads.finish('3001', 0, 80);
    const limits = { ...autopostLimits, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, reads, morning, { limits }));
    await runAutopostTick(buildDependencies(store, fakeX, reads, morning + minute, { limits }));

    expect(fakeX.posted).toHaveLength(1);
    expect(fakeX.posted[0].quotePostID).toBeNull();
    expect(fakeX.posted[0].text).toContain('12 of 400 could buy: https://lurka.example/p/3000');
    expect(fakeX.posted[0].text).not.toContain('/p/3001');
  });
});
