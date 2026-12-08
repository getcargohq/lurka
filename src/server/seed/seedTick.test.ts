import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LaunchCandidate, PublicResult, PublicStart, SeedLimits } from '../../types';
import { postReadBucket } from '../autopost/autopostKeys';
import { createFileResultStore } from '../store/fileResultStore';
import type { ResultStore } from '../store/resultStore.types';
import { seedHandleKey } from './seedKeys';
import { getSeedSettings } from './seedSettings';
import { runSeedTick } from './seedTick';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** 2026-11-28 at 03:00 UTC, after the default seed hour. */
const NOW = Date.parse('2026-11-28T03:00:00.000Z');
const LIMITS: SeedLimits = { dailyReads: 20, hourUTC: 2 };

const FOLDERS: string[] = [];

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(FOLDERS.map((folder) => rm(folder, { recursive: true, force: true })));
  FOLDERS.length = 0;
});

function getLoggedLines(): string[] {
  return vi.mocked(console.info).mock.calls.map(([line]) => String(line));
}

async function createStore(): Promise<ResultStore> {
  const folder = await mkdtemp(join(tmpdir(), 'lurka-seed-'));
  FOLDERS.push(folder);
  return createFileResultStore(folder);
}

/** One item of `x.getUserPosts`, in the connector's shape. */
function buildRawPost(
  handle: string,
  postID: string,
  options: { ageHours?: number; replies?: number; text?: string; isRepost?: boolean } = {}
) {
  const ageHours = options.ageHours !== undefined ? options.ageHours : 48;
  return {
    tweet_id: postID,
    text: options.text !== undefined ? options.text : `We just launched ${postID}.`,
    created_at: new Date(NOW - ageHours * HOUR).toISOString(),
    like_count: 100,
    retweet_count: 10,
    reply_count: options.replies !== undefined ? options.replies : 5,
    quote_count: 1,
    view_count: 9000,
    is_retweet: options.isRepost === true,
    author: { user_id: '70', handle, name: 'Acme', description: 'We build pricing tools.' }
  };
}

/** X and Cargo as seeding meets them: timelines per handle, a launch check, public reads. */
function createWorld(timelines: Record<string, unknown>) {
  const started: string[] = [];
  const checked: string[][] = [];
  const fetched: string[] = [];
  const results = new Map<string, PublicResult>();
  return {
    started,
    checked,
    fetched,
    results,
    getUserPosts: async (handle: string): Promise<unknown> => {
      fetched.push(handle);
      const timeline = timelines[handle];
      if (timeline instanceof Error) throw timeline;
      return timeline !== undefined ? timeline : [];
    },
    checkLaunches: async (candidates: LaunchCandidate[]) => {
      checked.push(candidates.map((candidate) => candidate.postID));
      return candidates
        .filter((candidate) => candidate.text.startsWith('We just launched') === true)
        .map((candidate) => ({ postID: candidate.postID, companyHandle: null }));
    },
    startRead: async (postID: string): Promise<PublicStart> => {
      started.push(postID);
      return { outcome: 'queued', place: started.length };
    },
    getResult: async (postID: string): Promise<PublicResult> => {
      const result = results.get(postID);
      return result !== undefined ? result : { outcome: 'notRead' };
    }
  };
}

function buildDependencies(
  store: ResultStore,
  world: ReturnType<typeof createWorld>,
  handles: string[],
  options: { now?: number; limits?: SeedLimits; publicReadsLeft?: number } = {}
) {
  return {
    store,
    handles,
    limits: options.limits !== undefined ? options.limits : LIMITS,
    getUserPosts: world.getUserPosts,
    checkLaunches: world.checkLaunches,
    startRead: world.startRead,
    getResult: world.getResult,
    getPublicReadsLeft: async () =>
      options.publicReadsLeft !== undefined ? options.publicReadsLeft : 100,
    now: options.now !== undefined ? options.now : NOW
  };
}

describe('seed reads', () => {
  it('are off unless LURKA_SEED_ENABLED is true', () => {
    expect(getSeedSettings({ LURKA_SEED_HANDLES: 'acme_example' })).toEqual({ outcome: 'off' });
  });

  it('wait for the seed hour', async () => {
    const world = createWorld({ acme_example: [buildRawPost('acme_example', '1')] });
    const store = await createStore();

    const report = await runSeedTick(
      buildDependencies(store, world, ['acme_example'], { now: NOW - 2 * HOUR })
    );

    expect(report).toEqual({ outcome: 'waiting' });
    expect(world.fetched).toEqual([]);
  });

  it('reads the most engaged launch of each handle, through the public line', async () => {
    const world = createWorld({
      acme_example: [
        buildRawPost('acme_example', '11', { replies: 4 }),
        buildRawPost('acme_example', '12', { replies: 40 }),
        buildRawPost('acme_example', '13', { replies: 90, text: 'Happy Friday, team.' })
      ],
      globex_example: [buildRawPost('globex_example', '21', { ageHours: 24 * 30 })]
    });
    const store = await createStore();

    const report = await runSeedTick(
      buildDependencies(store, world, ['acme_example', 'globex_example'])
    );

    expect(world.started).toEqual(['12', '21']);
    expect(world.checked[0]).toEqual(['13', '12', '11']);
    expect(report).toMatchObject({ outcome: 'ticked', readsStarted: 2 });
    expect(getLoggedLines()).toEqual([
      'Seed reads picked 12 for @acme_example (engagement 93, 2 days old)',
      'Seed reads picked 21 for @globex_example (engagement 23, 30 days old)'
    ]);
  });

  it('leaves out replies, reposts and posts outside 12 hours to 180 days', async () => {
    const world = createWorld({
      acme_example: [
        buildRawPost('acme_example', '1', { text: '@someone We just launched it, yes!' }),
        buildRawPost('acme_example', '2', { isRepost: true }),
        buildRawPost('acme_example', '3', { ageHours: 6 }),
        buildRawPost('acme_example', '4', { ageHours: 181 * 24 }),
        buildRawPost('globex_example', '5')
      ]
    });
    const store = await createStore();

    const report = await runSeedTick(buildDependencies(store, world, ['acme_example']));

    expect(world.checked).toEqual([]);
    expect(world.started).toEqual([]);
    expect(report).toMatchObject({
      handles: { acme_example: { outcome: 'skipped', reason: 'noLaunch' } }
    });
    expect(await store.get(seedHandleKey('acme_example'))).toMatchObject({ day: '2026-11-28' });
  });

  it('marks a handle with no launch done, with the reason', async () => {
    const world = createWorld({
      acme_example: [buildRawPost('acme_example', '1', { text: 'Our offsite was great.' })]
    });
    const store = await createStore();

    await runSeedTick(buildDependencies(store, world, ['acme_example']));

    expect(getLoggedLines()).toEqual([
      'Seed reads skipped @acme_example: no launch (the launch check kept none of 1 posts)'
    ]);
    expect(await store.get(seedHandleKey('acme_example'))).toMatchObject({
      result: { outcome: 'skipped', reason: 'noLaunch' }
    });
  });

  it('starts no more than the daily cap, and ends the day there', async () => {
    const handles = ['a_example', 'b_example', 'c_example'];
    const world = createWorld(
      Object.fromEntries(
        handles.map((handle, index) => [handle, [buildRawPost(handle, `${index}`)]])
      )
    );
    const store = await createStore();
    const limits = { dailyReads: 2, hourUTC: 2 };

    await runSeedTick(buildDependencies(store, world, handles, { limits }));
    const later = await runSeedTick(
      buildDependencies(store, world, handles, { limits, now: NOW + 60_000 })
    );

    expect(world.started).toEqual(['0', '1']);
    expect(later).toEqual({ outcome: 'doneToday' });
    expect(await store.get(seedHandleKey('c_example'))).toBeNull();
  });

  it('starts nothing while the public budget is spent, and carries on once it is not', async () => {
    const world = createWorld({ acme_example: [buildRawPost('acme_example', '1')] });
    const store = await createStore();

    const spent = await runSeedTick(
      buildDependencies(store, world, ['acme_example'], { publicReadsLeft: 0 })
    );
    await runSeedTick(buildDependencies(store, world, ['acme_example'], { now: NOW + 60_000 }));

    expect(spent).toEqual({ outcome: 'ticked', readsStarted: 0, handles: {} });
    expect(world.started).toEqual(['1']);
  });

  it('never seeds a handle twice, even on a later day', async () => {
    const world = createWorld({ acme_example: [buildRawPost('acme_example', '1')] });
    const store = await createStore();

    await runSeedTick(buildDependencies(store, world, ['acme_example']));
    await runSeedTick(buildDependencies(store, world, ['acme_example'], { now: NOW + 3 * DAY }));

    expect(world.fetched).toEqual(['acme_example']);
    expect(world.started).toEqual(['1']);
  });

  it('never reads a post read before, by autopost or on its public page', async () => {
    const world = createWorld({
      acme_example: [buildRawPost('acme_example', '1')],
      globex_example: [buildRawPost('globex_example', '2')]
    });
    world.results.set('2', { outcome: 'queued', place: 1, isBudgetSpent: false });
    const store = await createStore();
    await store.claim(postReadBucket('1'), 1);

    await runSeedTick(buildDependencies(store, world, ['acme_example', 'globex_example']));

    expect(world.started).toEqual([]);
    expect(getLoggedLines()).toEqual([
      'Seed reads skipped @acme_example: already read (1)',
      'Seed reads skipped @globex_example: already read (2)'
    ]);
  });

  it('marks a handle X cannot find, and moves on to the next', async () => {
    const world = createWorld({
      gone_example: [],
      acme_example: [buildRawPost('acme_example', '1')]
    });
    const store = await createStore();

    await runSeedTick(buildDependencies(store, world, ['gone_example', 'acme_example']));

    expect(world.started).toEqual(['1']);
    expect(getLoggedLines()[0]).toBe(
      'Seed reads skipped @gone_example: account not found (X has no posts for this handle)'
    );
    expect(await store.get(seedHandleKey('gone_example'))).toMatchObject({
      result: { outcome: 'skipped', reason: 'notFound' }
    });
  });

  it('tries a handle X refused again the next day, not the next minute', async () => {
    const world = createWorld({ acme_example: { fallbackErrorMessage: 'Rate limit' } });
    const store = await createStore();

    await runSeedTick(buildDependencies(store, world, ['acme_example']));
    await runSeedTick(buildDependencies(store, world, ['acme_example'], { now: NOW + 60_000 }));
    await runSeedTick(buildDependencies(store, world, ['acme_example'], { now: NOW + DAY }));

    expect(world.fetched).toEqual(['acme_example', 'acme_example']);
    expect(getLoggedLines()[0]).toBe('Seed reads skipped @acme_example: X refused (Rate limit)');
    expect(await store.get(seedHandleKey('acme_example'))).toBeNull();
  });

  it('works through a few handles a minute', async () => {
    const handles = Array.from({ length: 7 }, (_, index) => `h${index}_example`);
    const world = createWorld(
      Object.fromEntries(
        handles.map((handle, index) => [handle, [buildRawPost(handle, `${index}`)]])
      )
    );
    const store = await createStore();

    await runSeedTick(buildDependencies(store, world, handles));
    expect(world.started).toHaveLength(5);
    await runSeedTick(buildDependencies(store, world, handles, { now: NOW + 60_000 }));
    expect(world.started).toHaveLength(7);
  });
});
