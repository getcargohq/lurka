import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPostSummary, getAt } from '../../lib/testFixtures';
import type {
  AutopostLimits,
  AutopostXClient,
  LaunchCandidate,
  LaunchConfirmation,
  PublicResult
} from '../../types';
import { createFileResultStore } from '../store/fileResultStore';
import type { ResultStore } from '../store/resultStore.types';
import { createFakeWriter } from '../x/xFixtures';
import { AUTOPOST_LIMITS, AUTOPOST_NOW, buildLaunch } from './autopostFixtures';
import { AUTOPOST_PENDING_KEY, companyKey, dayReadsKey, postReadBucket } from './autopostKeys';
import { runAutopostTick } from './autopostTick';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const FOLDERS: string[] = [];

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
  await Promise.all(FOLDERS.map((folder) => rm(folder, { recursive: true, force: true })));
  FOLDERS.length = 0;
});

async function createStore(): Promise<ResultStore> {
  const folder = await mkdtemp(join(tmpdir(), 'lurka-autopost-'));
  FOLDERS.push(folder);
  return createFileResultStore(folder);
}

/**
 * X as autopost sees it: one page of search results, or a refusal, the replies sent under
 * launches and the posts made on the bot's timeline.
 */
function createFakeX(candidates: LaunchCandidate[], failure: string | null = null) {
  const { writer, posts, replies } = createFakeWriter();
  const searches: string[] = [];
  const client: AutopostXClient = {
    ...writer,
    searchRecent: async (request) => {
      searches.push(request.query);
      if (failure !== null) throw new Error(failure);
      return { candidates, nextToken: null };
    }
  };
  return { client, posted: posts, replied: replies, searches };
}

/** The launch check's answer for these posts: each a launch, with no company found. */
function confirmAll(postIDs: string[]): LaunchConfirmation[] {
  return postIDs.map((postID) => ({ postID, companyHandle: null }));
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
      results.set(postID, { outcome: 'done', summary: buildPostSummary(couldBuy, engaged) });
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
    checkLaunches?: (candidates: LaunchCandidate[]) => Promise<LaunchConfirmation[]>;
  } = {}
) {
  return {
    client: fakeX.client,
    store,
    account: { userID: '900', handle: 'lurka' },
    limits: options.limits !== undefined ? options.limits : AUTOPOST_LIMITS,
    isDryRun: options.isDryRun === true,
    checkLaunches:
      options.checkLaunches !== undefined
        ? options.checkLaunches
        : async (candidates: LaunchCandidate[]) =>
            confirmAll(candidates.map(({ postID }) => postID)),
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

    const first = await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE));

    expect(first).toMatchObject({
      outcome: 'ticked',
      discovery: { searched: 7, readsStarted: 5 }
    });
    expect(reads.started).toEqual(['3000', '3001', '3002', '3003', '3004']);
    expect(fakeX.searches).toHaveLength(1);
    expect(await store.get(AUTOPOST_PENDING_KEY)).toHaveLength(5);
    expect(await store.get(dayReadsKey('2026-11-28'))).toHaveLength(5);
  });

  it('reads only the launches the launch check keeps, and logs each verdict', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(4));
    const reads = createReads();
    const checked: string[][] = [];
    const dependencies = buildDependencies(store, fakeX, reads, AUTOPOST_NOW, {
      checkLaunches: async (candidates) => {
        checked.push(candidates.map(({ postID }) => postID));
        return confirmAll(['3001', '3003']);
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
    const failing = async (): Promise<LaunchConfirmation[]> => {
      throw new Error('The model timed out');
    };

    const first = await runAutopostTick(
      buildDependencies(store, fakeX, reads, AUTOPOST_NOW, { checkLaunches: failing })
    );
    await runAutopostTick(
      buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE, { checkLaunches: failing })
    );
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + HOUR));

    expect(first).toMatchObject({ discovery: null, discoveryFailure: 'The model timed out' });
    expect(fakeX.searches).toHaveLength(2);
    expect(reads.started).toEqual(['3000', '3001', '3002']);
  });

  it('searches again the next hour when no launch passes, four times a day at most', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(3));
    const reads = createReads();
    const options = { checkLaunches: async (): Promise<LaunchConfirmation[]> => [] };

    for (const offset of [0, MINUTE, HOUR, 2 * HOUR, 3 * HOUR, 4 * HOUR, 5 * HOUR]) {
      await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + offset, options));
    }

    expect(fakeX.searches).toHaveLength(4);
    expect(reads.started).toEqual([]);
    expect(getLoggedLines()).toContainEqual(
      expect.stringContaining('Autopost found no launch to read on try 1 of 4 today')
    );
  });

  it('stops searching for the day once a try starts a read', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(2));
    const reads = createReads();
    const none = { checkLaunches: async (): Promise<LaunchConfirmation[]> => [] };

    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW, none));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + HOUR));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + 2 * HOUR));

    expect(fakeX.searches).toHaveLength(2);
    expect(reads.started).toEqual(['3000', '3001']);
  });

  it('does not search before the discover hour', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(2));

    await runAutopostTick(buildDependencies(store, fakeX, createReads(), AUTOPOST_NOW - 3 * HOUR));

    expect(fakeX.searches).toEqual([]);
  });

  it('reads a post only once, even when it is found again', async () => {
    const store = await createStore();
    await store.claim(postReadBucket('3000'), 1);
    const reads = createReads();

    const report = await runAutopostTick(
      buildDependencies(store, createFakeX(buildLaunches(2)), reads, AUTOPOST_NOW)
    );

    expect(reads.started).toEqual(['3001']);
    expect(report).toMatchObject({ discovery: { skipped: { alreadySeen: 1 } } });
  });

  it('drops launches read before ahead of the launch check, so new ones fill the day', async () => {
    const store = await createStore();
    const launches = buildLaunches(25);
    const seen = launches.slice(0, 20).map(({ postID }) => postID);
    for (const postID of seen) await store.claim(postReadBucket(postID), 1);
    const checked: string[] = [];
    const reads = createReads();
    const dependencies = buildDependencies(store, createFakeX(launches), reads, AUTOPOST_NOW, {
      checkLaunches: async (candidates) => {
        checked.push(...candidates.map(({ postID }) => postID));
        return confirmAll(candidates.map(({ postID }) => postID));
      }
    });

    const report = await runAutopostTick(dependencies);

    expect(checked).toEqual(['3020', '3021', '3022', '3023', '3024']);
    expect(reads.started).toEqual(['3020', '3021', '3022', '3023', '3024']);
    expect(report).toMatchObject({ discovery: { skipped: { alreadySeen: 20 }, readsStarted: 5 } });
  });

  it('keeps the company the launch check found for each launch it reads', async () => {
    const store = await createStore();
    const reads = createReads();
    const dependencies = buildDependencies(
      store,
      createFakeX(buildLaunches(2)),
      reads,
      AUTOPOST_NOW,
      {
        checkLaunches: async () => [
          { postID: '3000', companyHandle: 'acmehq' },
          { postID: '3001', companyHandle: null }
        ]
      }
    );

    await runAutopostTick(dependencies);

    expect(await store.get(companyKey('3000'))).toBe('acmehq');
    expect(await store.get(companyKey('3001'))).toBeNull();
    expect(getLoggedLines()).toContainEqual(expect.stringContaining('3000 (score'));
    expect(getLoggedLines()).toContainEqual(expect.stringContaining('@acmehq'));
  });

  it('tries a refused search again the next hour, not every minute', async () => {
    const store = await createStore();
    const fakeX = createFakeX([], 'X answered HTTP 403: client-not-enrolled');
    const reads = createReads();

    const first = await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + HOUR));

    expect(first).toMatchObject({
      discovery: null,
      discoveryFailure: 'X answered HTTP 403: client-not-enrolled'
    });
    expect(fakeX.searches).toHaveLength(2);
    expect(reads.started).toEqual([]);
  });
});

describe('autopost replies under launches', () => {
  it('replies under each finished launch with its counts, one per hour, three a day, tagging nobody', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(5));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    for (const postID of reads.started) reads.finish(postID, 37, 1240);

    const ticks = [MINUTE, 2 * MINUTE, HOUR + MINUTE, 2 * HOUR + MINUTE, 3 * HOUR + MINUTE];
    for (const offset of ticks) {
      await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + offset));
    }

    expect(fakeX.replied.map((reply) => reply.postID)).toEqual(['3000', '3001', '3002']);
    for (const reply of fakeX.replied) {
      expect(reply.text).toContain('37');
      expect(reply.text.endsWith(`https://lurka.example/p/${reply.postID}`)).toBe(true);
      expect(reply.text).not.toContain('@');
    }
    expect(new Set(fakeX.replied.map((reply) => reply.text.split(' https')[0])).size).toBe(3);
    expect(fakeX.posted).toEqual([]);
  });

  it('replies under the launch itself, posts nothing on its timeline, and never names the author', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    reads.finish('3000', 37, 1240);

    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE));

    expect(fakeX.posted).toEqual([]);
    expect(fakeX.replied).toHaveLength(1);
    const reply = getAt(fakeX.replied, 0);
    expect(reply.postID).toBe('3000');
    expect(reply.text.toLowerCase()).toContain('this launch');
    expect(reply.text.endsWith('https://lurka.example/p/3000')).toBe(true);
    expect(reply.text).not.toContain('@');
    expect(reply.text).not.toContain('maker0');
    expect(getLoggedLines()).toContainEqual(expect.stringContaining('Autopost replied to 3000: '));
  });

  it('logs a reply that is refused, and does not try that launch again', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    fakeX.client.reply = async () => {
      throw new Error('x.replyToPost did not finish: replies are limited');
    };
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    reads.finish('3000', 37, 1240);

    const report = await runAutopostTick(
      buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE)
    );

    expect(report).toMatchObject({ replied: 0, dropped: 1 });
    expect(vi.mocked(console.error).mock.calls.map(([line]) => String(line))).toEqual([
      'Autopost could not reply to 3000: x.replyToPost did not finish: replies are limited'
    ]);
    expect(await store.get(AUTOPOST_PENDING_KEY)).toEqual([]);
  });

  it('skips reads with no buyers and reads that failed', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(3));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    reads.finish('3000', 0, 500);
    reads.fail('3001');
    reads.finish('3002', 4, 90);

    const report = await runAutopostTick(
      buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE)
    );

    expect(report).toMatchObject({ replied: 1, dropped: 2 });
    expect(fakeX.replied.map((reply) => reply.postID)).toEqual(['3002']);
    expect(await store.get(AUTOPOST_PENDING_KEY)).toEqual([]);
  });

  it('waits for the post hour before replying', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();
    const early = AUTOPOST_NOW - HOUR;
    await runAutopostTick(buildDependencies(store, fakeX, reads, early));
    reads.finish('3000', 3, 60);

    await runAutopostTick(buildDependencies(store, fakeX, reads, early + MINUTE));
    expect(fakeX.replied).toEqual([]);

    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE));
    expect(fakeX.replied.map((reply) => reply.postID)).toEqual(['3000']);
  });

  it('never replies to a launch twice, even when its pending entry comes back', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    const pending = await store.get(AUTOPOST_PENDING_KEY);
    reads.finish('3000', 3, 60);
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + MINUTE));

    // A retry that lost the write of the pending list sees the launch again the next hour.
    await store.write(AUTOPOST_PENDING_KEY, pending);
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + HOUR + MINUTE));

    expect(fakeX.replied).toHaveLength(1);
  });

  it('answers busy to a second tick in the same minute', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(1));
    const reads = createReads();

    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));
    const second = await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW));

    expect(second).toEqual({ outcome: 'busy' });
  });
});

describe('an autopost dry run', () => {
  it('logs the launches it would read and starts no read', async () => {
    const store = await createStore();
    const fakeX = createFakeX(buildLaunches(2));
    const reads = createReads();
    const dependencies = buildDependencies(store, fakeX, reads, AUTOPOST_NOW, { isDryRun: true });

    const report = await runAutopostTick(dependencies);

    expect(report).toMatchObject({ isDryRun: true, discovery: { picked: ['3000', '3001'] } });
    expect(reads.started).toEqual([]);
    expect(fakeX.posted).toEqual([]);
    expect(fakeX.replied).toEqual([]);
    expect(await store.get(AUTOPOST_PENDING_KEY)).toBeNull();
    expect(getLoggedLines().filter((line) => line.includes('would read'))).toEqual([
      expect.stringContaining('would read 3000'),
      expect.stringContaining('would read 3001')
    ]);
  });
});

describe('the autopost digest', () => {
  it('posts yesterday’s reads with buyers once, tagging their authors when no company is known', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    for (const postID of ['3000', '3001', '3002']) {
      await store.prepend(dayReadsKey('2026-11-27'), postID, 20);
    }
    reads.finish('3000', 12, 400);
    reads.finish('3001', 0, 800);
    reads.finish('3002', 5, 150);
    const limits = { ...AUTOPOST_LIMITS, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, reads, morning, { limits }));
    await runAutopostTick(buildDependencies(store, fakeX, reads, morning + MINUTE, { limits }));

    expect(fakeX.posted).toHaveLength(1);
    expect(getAt(fakeX.posted, 0).split('\n').slice(2)).toEqual([
      '@acme: 12 of 400 could buy: https://lurka.example/p/3000',
      '@acme: 5 of 150 could buy: https://lurka.example/p/3002'
    ]);
    expect(getLoggedLines()).toContainEqual(
      expect.stringContaining('Autopost posted the 2026-11-28 digest')
    );
  });

  it('tags the company the launch check found, in place of the author', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    await store.prepend(dayReadsKey('2026-11-27'), '3000', 20);
    await store.write(companyKey('3000'), 'acmehq');
    reads.finish('3000', 12, 400);
    const limits = { ...AUTOPOST_LIMITS, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, reads, morning, { limits }));

    expect(getAt(fakeX.posted, 0).split('\n').slice(2)).toEqual([
      '@acmehq: 12 of 400 could buy: https://lurka.example/p/3000'
    ]);
  });

  it('lists a launch already replied to, and still replies to a launch it listed', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    for (const postID of ['3000', '3001']) {
      await store.prepend(dayReadsKey('2026-11-27'), postID, 20);
      reads.finish(postID, 10, 300);
    }
    const pickedAt = '2026-11-27T14:00:00.000Z';
    await store.write(AUTOPOST_PENDING_KEY, [
      { postID: '3000', day: '2026-11-27', pickedAt },
      { postID: '3001', day: '2026-11-27', pickedAt }
    ]);
    const limits = {
      ...AUTOPOST_LIMITS,
      isDigestEnabled: true,
      discoverHourUTC: 23,
      digestHourUTC: 16
    };

    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW, { limits }));
    await runAutopostTick(buildDependencies(store, fakeX, reads, AUTOPOST_NOW + HOUR, { limits }));

    expect(fakeX.replied.map((reply) => reply.postID)).toEqual(['3000', '3001']);
    expect(fakeX.posted).toHaveLength(1);
    expect(getAt(fakeX.posted, 0)).toContain('/p/3000');
    expect(getAt(fakeX.posted, 0)).toContain('/p/3001');
  });

  it('posts a digest of one launch with 50 or more people engaged, worded for one', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    await store.prepend(dayReadsKey('2026-11-27'), '3000', 20);
    await store.prepend(dayReadsKey('2026-11-27'), '3001', 20);
    reads.finish('3000', 6, 50);
    reads.finish('3001', 6, 49);
    const limits = { ...AUTOPOST_LIMITS, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, reads, morning, { limits }));

    expect(fakeX.posted).toHaveLength(1);
    const lines = getAt(fakeX.posted, 0).split('\n');
    expect(lines.slice(2)).toEqual(['@acme: 6 of 50 could buy: https://lurka.example/p/3000']);
    expect(lines[0]).not.toContain('launches');
  });

  it('logs once that no launches were read yesterday, and posts nothing', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const limits = { ...AUTOPOST_LIMITS, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, createReads(), morning, { limits }));
    await runAutopostTick(
      buildDependencies(store, fakeX, createReads(), morning + MINUTE, { limits })
    );

    expect(fakeX.posted).toEqual([]);
    expect(getLoggedLines()).toEqual([
      'Autopost skipped the 2026-11-28 digest: no launches were read on 2026-11-27'
    ]);
  });

  it('logs that yesterday’s reads had nothing worth posting, and posts nothing', async () => {
    const store = await createStore();
    const fakeX = createFakeX([]);
    const reads = createReads();
    await store.prepend(dayReadsKey('2026-11-27'), '3000', 20);
    await store.prepend(dayReadsKey('2026-11-27'), '3001', 20);
    reads.finish('3000', 0, 400);
    const limits = { ...AUTOPOST_LIMITS, isDigestEnabled: true, discoverHourUTC: 23 };
    const morning = Date.parse('2026-11-28T09:00:00.000Z');

    await runAutopostTick(buildDependencies(store, fakeX, reads, morning, { limits }));

    expect(fakeX.posted).toEqual([]);
    expect(getLoggedLines()).toEqual([
      'Autopost skipped the 2026-11-28 digest: none of the 2 launches read on 2026-11-27 was big enough and fit in one post (1 finished)'
    ]);
  });
});
