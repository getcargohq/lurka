import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicStart } from '../../types';

// Reads run in `after()`: the tests hold them, so a held read is a read still running, and one
// never run is a read whose instance died.
const pending: (() => Promise<void>)[] = [];
const request = { address: '203.0.113.1' };

vi.mock('next/server', () => ({
  after: (callback: () => Promise<void>) => {
    pending.push(callback);
  },
  connection: async () => undefined
}));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': request.address })
}));

// Posts with no fixture fail half a second into their read, which is enough to finish one.
const posts = ['9000000000001', '9000000000002', '9000000000003', '9000000000004'];
const noon = Date.parse('2026-12-03T12:00:00.000Z');
const state = { folder: '' };

async function load() {
  vi.resetModules();
  return import('./publicResults');
}

async function runNextHeldRead() {
  const callback = pending.shift();
  if (callback === undefined) throw new Error('No read is running.');
  await callback();
}

beforeEach(async () => {
  pending.length = 0;
  request.address = '203.0.113.1';
  state.folder = await mkdtemp(join(tmpdir(), 'lurka-queue-'));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(noon);
  vi.stubEnv('LURKA_TEST_FIXTURES', 'true');
  vi.stubEnv('LURKA_CACHE_DIR', state.folder);
  vi.stubEnv('PUBLIC_CONCURRENT_READS', '2');
  vi.stubEnv('PUBLIC_DAILY_READ_BUDGET', '10');
  vi.stubEnv('PUBLIC_VISITOR_DAILY_CAP', '100');
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(state.folder, { recursive: true, force: true });
});

describe('the public read queue', () => {
  it('never refuses a new post: past the slots, each waits with its place in line', async () => {
    const { startPublicRead, getPublicResult, getPublicQueuePlace } = await load();
    const starts: PublicStart[] = [];
    for (const postID of posts) starts.push(await startPublicRead(postID));

    expect(starts).toEqual([
      { outcome: 'started' },
      { outcome: 'started' },
      { outcome: 'queued', place: 1 },
      { outcome: 'queued', place: 2 }
    ]);
    expect(pending).toHaveLength(2);
    expect(await getPublicResult(posts[3])).toEqual({
      outcome: 'queued',
      place: 2,
      isBudgetSpent: false
    });
    expect(await getPublicQueuePlace(posts[3])).toBe(2);
    expect(await getPublicQueuePlace(posts[0])).toBeNull();
    expect(await startPublicRead(posts[3])).toEqual({ outcome: 'queued', place: 2 });
  });

  it('hands a finished read’s slot to the next post in line', async () => {
    vi.stubEnv('PUBLIC_CONCURRENT_READS', '1');
    const { startPublicRead, getPublicResult } = await load();
    await startPublicRead(posts[0]);
    await startPublicRead(posts[1]);
    await runNextHeldRead();

    expect((await getPublicResult(posts[0])).outcome).toBe('failed');
    expect((await getPublicResult(posts[1])).outcome).toBe('running');
    expect(pending).toHaveLength(1);
  });

  it('starts a waiting post from a status poll once a slot is free', async () => {
    vi.stubEnv('PUBLIC_CONCURRENT_READS', '1');
    const { startPublicRead, pollPublicResult } = await load();
    await startPublicRead(posts[0]);
    await startPublicRead(posts[1]);
    // The read finishes late in its request, so it leaves the next start to a poll.
    vi.setSystemTime(noon + 3 * 60 * 1000);
    await runNextHeldRead();
    expect(pending).toHaveLength(0);

    expect((await pollPublicResult(posts[1])).outcome).toBe('running');
    expect(pending).toHaveLength(1);
  });

  it('keeps posts past the day’s budget in line and starts them the next UTC day', async () => {
    vi.stubEnv('PUBLIC_DAILY_READ_BUDGET', '1');
    vi.stubEnv('PUBLIC_CONCURRENT_READS', '5');
    const { startPublicRead, pollPublicResult } = await load();
    await startPublicRead(posts[0]);

    expect(await startPublicRead(posts[1])).toEqual({ outcome: 'queued', place: 1 });
    expect(await pollPublicResult(posts[1])).toEqual({
      outcome: 'queued',
      place: 1,
      isBudgetSpent: true
    });

    vi.setSystemTime(Date.parse('2026-12-04T00:01:00.000Z'));
    expect((await pollPublicResult(posts[1])).outcome).toBe('running');
  });

  it('reads the older budget name when the new one is unset', async () => {
    vi.stubEnv('PUBLIC_DAILY_READ_BUDGET', '');
    vi.stubEnv('PUBLIC_DAILY_POST_CAP', '1');
    vi.stubEnv('PUBLIC_CONCURRENT_READS', '5');
    const { startPublicRead } = await load();
    await startPublicRead(posts[0]);

    expect(await startPublicRead(posts[1])).toEqual({ outcome: 'queued', place: 1 });
  });

  it('frees the slot of a read whose instance died, and puts that post back in line', async () => {
    vi.stubEnv('PUBLIC_CONCURRENT_READS', '1');
    const { startPublicRead, pollPublicResult } = await load();
    await startPublicRead(posts[0]);
    await startPublicRead(posts[1]);
    pending.length = 0;

    vi.setSystemTime(noon + 14 * 60 * 1000);
    expect((await pollPublicResult(posts[1])).outcome).toBe('queued');

    vi.setSystemTime(noon + 16 * 60 * 1000);
    expect((await pollPublicResult(posts[1])).outcome).toBe('running');
    expect(await pollPublicResult(posts[0])).toEqual({
      outcome: 'queued',
      place: 1,
      isBudgetSpent: false
    });
  });

  it('gives a read that died one more try, then answers it as failed instead of spending again', async () => {
    const { startPublicRead, pollPublicResult } = await load();
    await startPublicRead(posts[0]);
    pending.length = 0;

    vi.setSystemTime(noon + 16 * 60 * 1000);
    expect((await pollPublicResult(posts[0])).outcome).toBe('running');
    pending.length = 0;

    vi.setSystemTime(noon + 32 * 60 * 1000);
    const result = await pollPublicResult(posts[0]);
    expect(result.outcome).toBe('failed');
    expect(pending).toHaveLength(0);
  });

  it('caps a visitor’s new posts, but not the reply bot’s', async () => {
    vi.stubEnv('PUBLIC_VISITOR_DAILY_CAP', '1');
    const { startPublicRead } = await load();
    await startPublicRead(posts[0]);

    expect((await startPublicRead(posts[1])).outcome).toBe('refused');
    expect(await startPublicRead(posts[1], 'bot')).toEqual({ outcome: 'started' });
    request.address = '203.0.113.2';
    expect(await startPublicRead(posts[2])).toEqual({ outcome: 'queued', place: 1 });
  });

  it('refreshes a day-old answer once, as a new check, and keeps the old answer when it fails', async () => {
    vi.stubEnv('PUBLIC_VISITOR_DAILY_CAP', '1');
    const { refreshPublicRead, startPublicRead, getPublicResult, getRecentPublicReads } =
      await load();
    const { getResultStore } = await import('../store/resultStore');
    const { getFixtureAnalysis, getFixtureReadPosts } = await import('./fixtures');
    const { toSummary } = await import('../../lib/summary');
    const fixture = getFixtureAnalysis(getFixtureReadPosts()[0].post.postID);
    if (fixture === undefined) throw new Error('No fixture post.');
    // A post with no fixture fails its read, which is the path a failed refresh takes.
    const postID = posts[0];
    const answer = {
      ...toSummary(fixture),
      post: { ...fixture.post, postID },
      judgedAt: new Date(noon - 2 * 60 * 60 * 1000).toISOString()
    };
    const store = getResultStore();
    await store.write(`public:${postID}`, { status: 'done', result: answer });
    await store.prepend('public-index', postID, 400);

    expect(await refreshPublicRead(postID)).toEqual({ outcome: 'answered' });
    expect(pending).toHaveLength(0);

    vi.setSystemTime(noon + 2 * 24 * 60 * 60 * 1000);
    expect(await refreshPublicRead(postID)).toEqual({ outcome: 'started' });
    expect(await refreshPublicRead(postID)).toEqual({ outcome: 'started' });
    expect(pending).toHaveLength(1);
    expect((await startPublicRead(posts[1])).outcome).toBe('refused');

    expect((await getPublicResult(postID)).outcome).toBe('running');
    const during = await getRecentPublicReads();
    const shown = [during.featured, ...during.others].map((summary) =>
      summary !== null ? summary.post.postID : ''
    );
    expect(shown).toContain(postID);

    await runNextHeldRead();
    expect(await getPublicResult(postID)).toEqual({
      outcome: 'done',
      summary: expect.objectContaining({ judgedAt: answer.judgedAt })
    });
    expect(await store.get(`public-previous:${postID}`)).toBeNull();
  });
});
