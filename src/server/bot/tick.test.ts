import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPublicResult } from '../../lib/reading';
import { buildPostSummary, getAt } from '../../lib/testFixtures';
import type { BotMention, BotXClient, StoredPublicRun } from '../../types';
import { createFileResultStore } from '../store/fileResultStore';
import type { ResultStore } from '../store/resultStore.types';
import { BOT_ACCOUNT, BOT_LIMITS, BOT_NOW, buildMention } from './botFixtures';
import { PENDING_KEY, runBotTick, SINCE_ID_KEY } from './tick';

const FOLDERS: string[] = [];

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(FOLDERS.map((folder) => rm(folder, { recursive: true, force: true })));
  FOLDERS.length = 0;
});

async function createStore(): Promise<ResultStore> {
  const folder = await mkdtemp(join(tmpdir(), 'lurka-bot-'));
  FOLDERS.push(folder);
  return createFileResultStore(folder);
}

/** X as the bot sees it: a mentions timeline served newest first, and the replies posted. */
function createFakeX(mentions: BotMention[]) {
  const posted: { text: string; inReplyToID: string }[] = [];
  const requests: { sinceID: string | null }[] = [];
  const client: BotXClient = {
    getMentions: async (request) => {
      requests.push({ sinceID: request.sinceID });
      const fresh = mentions
        .filter((mention) => request.sinceID === null || mention.mentionID > request.sinceID)
        .sort((left, right) => (left.mentionID < right.mentionID ? 1 : -1));
      return {
        mentions: fresh,
        newestID: fresh.length > 0 ? getAt(fresh, 0).mentionID : null,
        nextToken: null
      };
    },
    postReply: async (request) => {
      posted.push(request);
      return { postID: `reply-${request.inReplyToID}` };
    }
  };
  return { client, posted, requests };
}

/** The public read as the store holds it: started by the bot, finished by the test. */
function createReads(store: ResultStore) {
  const started: string[] = [];
  return {
    started,
    startRead: async (postID: string) => {
      started.push(postID);
      const existing = await store.get<StoredPublicRun>(`public:${postID}`);
      if (existing !== null && existing.status === 'done') return { outcome: 'answered' as const };
      await store.write<StoredPublicRun>(`public:${postID}`, {
        status: 'running',
        startedAt: new Date(BOT_NOW).toISOString(),
        post: null,
        progress: null
      });
      return { outcome: 'started' as const };
    },
    getResult: async (postID: string) => {
      const stored = await store.get<StoredPublicRun>(`public:${postID}`);
      return stored !== null && stored.status === 'queued'
        ? { outcome: 'queued' as const, place: 1, isBudgetSpent: false }
        : toPublicResult(stored);
    },
    finish: (postID: string, couldBuy: number, engaged: number) =>
      store.write<StoredPublicRun>(`public:${postID}`, {
        status: 'done',
        result: buildPostSummary(couldBuy, engaged)
      })
  };
}

function buildDependencies(
  store: ResultStore,
  client: BotXClient,
  reads: ReturnType<typeof createReads>,
  now: number
) {
  return {
    client,
    store,
    account: BOT_ACCOUNT,
    limits: BOT_LIMITS,
    startRead: reads.startRead,
    getResult: reads.getResult,
    getAnswerURL: (postID: string) => `https://lurka.example/p/${postID}`,
    now
  };
}

const MINUTE = 60_000;

describe('a tick of the reply bot', () => {
  it('starts the read, then answers in the mention’s thread once it is done', async () => {
    const store = await createStore();
    const fakeX = createFakeX([buildMention()]);
    const reads = createReads(store);

    const first = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    expect(first).toMatchObject({ outcome: 'ticked', mentionCount: 1, accepted: 1, replied: 0 });
    expect(reads.started).toEqual(['1000']);
    expect(fakeX.posted).toEqual([]);

    await reads.finish('1000', 41, 2300);
    const second = await runBotTick(
      buildDependencies(store, fakeX.client, reads, BOT_NOW + MINUTE)
    );

    expect(second).toMatchObject({ outcome: 'ticked', mentionCount: 0, replied: 1 });
    expect(fakeX.posted).toEqual([
      {
        text: '41 of 2,300 people who engaged could buy. See the breakdown: https://lurka.example/p/1000',
        inReplyToID: '5001'
      }
    ]);
    expect(fakeX.requests[1]).toEqual({ sinceID: '5001' });
    expect(await store.get(PENDING_KEY)).toEqual([]);
  });

  it('answers in the same tick when the post was read before', async () => {
    const store = await createStore();
    const fakeX = createFakeX([buildMention()]);
    const reads = createReads(store);
    await reads.finish('1000', 0, 312);

    await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    expect(fakeX.posted.map((reply) => reply.text)).toEqual([
      'None of the 312 people who engaged look like buyers yet. See the breakdown: https://lurka.example/p/1000'
    ]);
  });

  it('answers each mention once, even when X serves it again', async () => {
    const store = await createStore();
    const fakeX = createFakeX([buildMention()]);
    const reads = createReads(store);
    await reads.finish('1000', 41, 2300);

    await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));
    await store.remove(SINCE_ID_KEY);
    const again = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW + MINUTE));

    expect(again).toMatchObject({ skipped: { duplicate: 1 }, replied: 0 });
    expect(fakeX.posted).toHaveLength(1);
  });

  it('answers a post once an hour and skips later mentions of it', async () => {
    const store = await createStore();
    const fakeX = createFakeX([
      buildMention({ mentionID: '5001', authorID: '41' }),
      buildMention({ mentionID: '5002', authorID: '43' })
    ]);
    const reads = createReads(store);
    await reads.finish('1000', 41, 2300);

    const report = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    expect(report).toMatchObject({ accepted: 1, skipped: { postRecentlyAnswered: 1 } });
    expect(fakeX.posted.map((reply) => reply.inReplyToID)).toEqual(['5001']);
  });

  it('answers one author three times a day at most', async () => {
    const store = await createStore();
    const mentions = ['5001', '5002', '5003', '5004'].map((mentionID, index) =>
      buildMention({ mentionID, repliedToID: `100${index}`, repliedTo: null })
    );
    const fakeX = createFakeX(mentions);
    const reads = createReads(store);

    const report = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    expect(report).toMatchObject({ accepted: 3, skipped: { authorCap: 1 } });
    expect(reads.started).toEqual(['1000', '1001', '1002']);
  });

  it('logs each mention it skips, with the mention and the reason', async () => {
    const store = await createStore();
    const mentions = ['5001', '5002', '5003', '5004'].map((mentionID, index) =>
      buildMention({ mentionID, repliedToID: `100${index}`, repliedTo: null })
    );
    const fakeX = createFakeX(mentions);
    const reads = createReads(store);

    await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    const lines = vi.mocked(console.info).mock.calls.map(([line]) => String(line));
    expect(lines).toContain(
      `Reply bot skipped mention 5004 by ${getAt(mentions, 3).authorID}: authorCap`
    );
    expect(lines).toContain('Reply bot accepted mention 5001, reading post 1000');
  });

  it('stops at the global daily cap, before starting any read', async () => {
    const store = await createStore();
    const mentions = ['5001', '5002'].map((mentionID, index) =>
      buildMention({
        mentionID,
        authorID: `4${index}`,
        repliedToID: `100${index}`,
        repliedTo: null
      })
    );
    const fakeX = createFakeX(mentions);
    const reads = createReads(store);
    const dependencies = {
      ...buildDependencies(store, fakeX.client, reads, BOT_NOW),
      limits: { ...BOT_LIMITS, dailyReplies: 1 }
    };

    const report = await runBotTick(dependencies);

    expect(report).toMatchObject({ accepted: 1, skipped: { dailyCap: 1 } });
    expect(reads.started).toEqual(['1000']);
  });

  it('skips its own posts, young or small accounts, and mentions without a post', async () => {
    const store = await createStore();
    const fakeX = createFakeX([
      buildMention({ mentionID: '5001', authorID: BOT_ACCOUNT.userID }),
      buildMention({
        mentionID: '5002',
        author: { userID: '42', createdAt: '2026-11-20T00:00:00.000Z', followersCount: 500 }
      }),
      buildMention({
        mentionID: '5003',
        author: { userID: '42', createdAt: '2020-01-01T00:00:00.000Z', followersCount: 3 }
      }),
      buildMention({ mentionID: '5004', repliedToID: null, repliedTo: null })
    ]);
    const reads = createReads(store);

    const report = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));

    expect(report).toMatchObject({
      accepted: 0,
      skipped: { ownPost: 1, youngAccount: 1, fewFollowers: 1, noTarget: 1 }
    });
    expect(reads.started).toEqual([]);
  });

  it('drops a reply whose read is still running after half an hour', async () => {
    const store = await createStore();
    const fakeX = createFakeX([buildMention()]);
    const reads = createReads(store);

    await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));
    const late = await runBotTick(
      buildDependencies(store, fakeX.client, reads, BOT_NOW + 31 * MINUTE)
    );

    expect(late).toMatchObject({ dropped: 1, replied: 0 });
    expect(await store.get(PENDING_KEY)).toEqual([]);
  });

  it('runs once per minute, so an overlapping call does nothing', async () => {
    const store = await createStore();
    const fakeX = createFakeX([buildMention()]);
    const reads = createReads(store);

    await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW));
    const overlap = await runBotTick(buildDependencies(store, fakeX.client, reads, BOT_NOW + 1000));

    expect(overlap).toEqual({ outcome: 'busy' });
    expect(fakeX.requests).toHaveLength(1);
  });
});
