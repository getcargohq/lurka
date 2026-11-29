import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPerson } from '../../lib/testFixtures';
import type { PostAnalysis, ReadPost, RecentContact } from '../../types';
import { createFakeUpstash } from '../store/fakeUpstash';
import { createFakeWorkspace } from './fakeWorkspace';
import { buildEngagerRow } from './live/engagerRecords';
import type { WorkspaceContext } from './workspaceReads.types';

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/server', () => ({ after: () => undefined, connection: async () => undefined }));

const workspaceUuid = 'workspace-1';
const judgedAt = '2026-11-21T12:00:00.000Z';
const company = { name: 'Acme', key: 'acme', domain: 'acme.example', source: 'website' as const };

function buildAnalysis(
  postID: string,
  people = [buildPerson('asker', { name: 'Ada Sample', company })]
): PostAnalysis {
  return {
    post: {
      postID,
      text: 'We launched',
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 1,
      repostCount: 0,
      quoteCount: 0,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: ''
    },
    counts: { reposts: 0, replies: 1, quotes: 0, engaged: people.length, people: people.length },
    breakdown: {
      couldBuy: people.length,
      creators: 0,
      engineers: 0,
      botsAndPromoters: 0,
      others: 0
    },
    previews: [],
    sellsTo: 'a CRM for small agencies',
    judgedAt,
    people,
    creditsUsed: 0
  };
}

function buildEntry(analysis: PostAnalysis): ReadPost {
  return {
    post: analysis.post,
    buyerCount: analysis.breakdown.couldBuy,
    peopleCount: analysis.counts.people,
    engagedCount: analysis.counts.engaged,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  };
}

const environment = { upstash: createFakeUpstash({ token: 'test-token' }) };

beforeEach(() => {
  vi.resetModules();
  environment.upstash = createFakeUpstash({ token: 'test-token' });
  vi.stubEnv('KV_REST_API_URL', 'https://fake.upstash.io/');
  vi.stubEnv('KV_REST_API_TOKEN', 'test-token');
  vi.stubGlobal('fetch', environment.upstash.fetch);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** A request in a fresh instance: the modules, and so the memory overlay, start empty. */
async function openInstance(
  workspace: ReturnType<typeof createFakeWorkspace>,
  cookieContacts: RecentContact[] = []
) {
  vi.resetModules();
  const reads = await import('./workspaceReads');
  const writes = await import('./workspaceWrites');
  const { getResultStore } = await import('../store/resultStore');
  const tasks: Promise<void>[] = [];
  const context: WorkspaceContext = {
    api: workspace.api,
    workspaceUuid,
    store: getResultStore(),
    getReadPosts: () => reads.listReadPosts(workspace.api),
    cookieContacts,
    runInBackground: (task) => {
      tasks.push(task());
    },
    getNow: () => Date.now()
  };
  return { context, reads, writes, finishBackground: () => Promise.all(tasks) };
}

function getWorkspaceValues(): [string, string][] {
  return [...environment.upstash.values.entries()].filter(([key]) => key.startsWith('workspace:'));
}

function seedRead(workspace: ReturnType<typeof createFakeWorkspace>, analysis: PostAnalysis) {
  workspace.meta.set('posts', { posts: [buildEntry(analysis)] });
  for (const person of analysis.people) {
    workspace.records.push({
      id: `seeded-${person.handle}`,
      data: buildEngagerRow(analysis, person, 'app'),
      isVisible: true
    });
  }
}

describe('a signed-in read', () => {
  it('lives in the model only: the store keeps a marker that names nobody', async () => {
    const workspace = createFakeWorkspace({
      isLagging: false,
      emails: { Ada: 'asker@acme.example' }
    });
    const { context, writes, finishBackground } = await openInstance(workspace);
    await context.store.write('public-people:100', buildAnalysis('100'));

    await writes.startWorkspaceRead(context, '100', null, false);
    await finishBackground();

    expect(workspace.records.map((record) => record.data.handle)).toEqual(['asker']);
    expect(workspace.records[0].data).toEqual(
      expect.objectContaining({ email: 'asker@acme.example', email_status: 'found' })
    );
    const stored = getWorkspaceValues();
    expect(stored.map(([key]) => key)).toEqual([`workspace:${workspaceUuid}:100`]);
    expect(JSON.parse(stored[0][1])).toEqual({
      status: 'saved',
      judgedAt,
      updatedAt: expect.any(String),
      isFindingEmails: false
    });
    expect(stored[0][1]).not.toContain('asker');
    expect(stored[0][1]).not.toContain('acme.example');

    const later = await openInstance(workspace);
    const result = await later.reads.getWorkspaceResult(later.context, '100');
    expect(result).toEqual({
      outcome: 'done',
      analysis: expect.objectContaining({
        judgedAt,
        people: [expect.objectContaining({ handle: 'asker', email: 'asker@acme.example' })]
      })
    });
  });

  it('shows a read just saved before the model returns its rows', async () => {
    const workspace = createFakeWorkspace({ isLagging: true, emails: {} });
    const { context, reads, writes, finishBackground } = await openInstance(workspace);
    // No company domain: nobody to look an email up for, so the save ends with the rows.
    const people = [buildPerson('asker')];
    await context.store.write('public-people:100', buildAnalysis('100', people));

    await writes.startWorkspaceRead(context, '100', null, false);
    await finishBackground();

    const sameInstance = await reads.getWorkspaceResult(context, '100');
    expect(sameInstance).toEqual({
      outcome: 'done',
      analysis: expect.objectContaining({ people: [expect.objectContaining({ handle: 'asker' })] })
    });

    const otherInstance = await openInstance(workspace);
    expect(await otherInstance.reads.getWorkspaceResult(otherInstance.context, '100')).toEqual(
      expect.objectContaining({
        outcome: 'running',
        progress: expect.objectContaining({ stage: 'answer' })
      })
    );

    workspace.catchUp();
    expect(await otherInstance.reads.getWorkspaceResult(otherInstance.context, '100')).toEqual(
      expect.objectContaining({ outcome: 'done' })
    );
  });

  it('removes a whole analysis an older version kept in the store, once the rows show it', async () => {
    const workspace = createFakeWorkspace({ isLagging: false, emails: {} });
    const analysis = buildAnalysis('100');
    seedRead(workspace, analysis);
    const { context, reads } = await openInstance(workspace);
    await context.store.write(`workspace:${workspaceUuid}:100`, {
      status: 'done',
      result: analysis
    });

    expect(await reads.getWorkspaceResult(context, '100')).toEqual(
      expect.objectContaining({ outcome: 'done' })
    );
    expect(getWorkspaceValues()).toEqual([]);
  });
});

describe('looking up a contact', () => {
  it('shows the email at once, before the model returns it, and keeps it out of the store', async () => {
    const workspace = createFakeWorkspace({
      isLagging: true,
      emails: { Ada: 'asker@acme.example' }
    });
    seedRead(workspace, buildAnalysis('100'));
    const { context, reads, writes, finishBackground } = await openInstance(workspace);

    const { lookup, recent } = await writes.lookUpContact(context, 'asker', 'email');
    await finishBackground();

    expect(lookup).toEqual({ outcome: 'found', value: 'asker@acme.example' });
    expect(workspace.records[0].data.email).toBe('');
    const shown = await reads.getWorkspaceResult(context, '100');
    expect(shown).toEqual({
      outcome: 'done',
      analysis: expect.objectContaining({
        people: [expect.objectContaining({ email: 'asker@acme.example', emailStatus: 'found' })]
      })
    });
    expect(JSON.stringify(getWorkspaceValues())).not.toContain('acme.example');

    // The refresh lands on another instance: the browser's cookie carries the answer there.
    const otherInstance = await openInstance(workspace, recent !== null ? [recent] : []);
    const board = await otherInstance.reads.getWorkspaceBoard(otherInstance.context);
    expect(board.people.map((person) => person.email)).toEqual(['asker@acme.example']);

    workspace.catchUp();
    expect(workspace.records[0].data.email).toBe('asker@acme.example');
  });
});

describe('the board', () => {
  it('builds from the rows of every post, the latest read each, in one query', async () => {
    const workspace = createFakeWorkspace({ isLagging: false, emails: {} });
    const first = buildAnalysis('100', [buildPerson('asker')]);
    const second = buildAnalysis('200', [buildPerson('builder'), buildPerson('asker')]);
    seedRead(workspace, first);
    seedRead(workspace, second);
    workspace.meta.set('posts', { posts: [buildEntry(second), buildEntry(first)] });
    const { context, reads } = await openInstance(workspace);
    workspace.queries.splice(0, workspace.queries.length);

    const board = await reads.getWorkspaceBoard(context);

    const rowQueries = workspace.queries.filter((query) => query.startsWith('SELECT * '));
    expect(rowQueries).toHaveLength(1);
    expect(rowQueries[0]).toContain("post_id = '100'");
    expect(rowQueries[0]).toContain("post_id = '200'");
    expect(board.people.map((person) => [person.handle, person.postIDs.length])).toEqual(
      expect.arrayContaining([
        ['asker', 2],
        ['builder', 1]
      ])
    );
  });
  it('names a post whose rows the workspace does not return yet, so the page checks again', async () => {
    const workspace = createFakeWorkspace({ isLagging: false, emails: {} });
    const saved = buildAnalysis('100', [buildPerson('asker')]);
    const notYetVisible = buildAnalysis('300', [buildPerson('newcomer')]);
    seedRead(workspace, saved);
    workspace.meta.set('posts', { posts: [buildEntry(notYetVisible), buildEntry(saved)] });
    const { context, reads } = await openInstance(workspace);

    const board = await reads.getWorkspaceBoard(context);

    expect(board.savingPostIDs).toEqual(['300']);
    expect(board.people.map((person) => person.handle)).toEqual(['asker']);
  });
});

describe('a post busy finding emails', () => {
  it('is told from the store marker alone, and frees itself once the lookups go quiet', async () => {
    const workspace = createFakeWorkspace({ isLagging: false, emails: {} });
    const analysis = buildAnalysis('100', [
      buildPerson('asker', { name: 'Ada Sample', company, emailStatus: 'pending' })
    ]);
    seedRead(workspace, analysis);
    const { context, reads } = await openInstance(workspace);
    const key = `workspace:${workspaceUuid}:100`;
    const marker = { status: 'saved', judgedAt, isFindingEmails: true };
    await context.store.write(key, { ...marker, updatedAt: new Date().toISOString() });

    expect(await reads.getPostBusyMessage(context, '100')).toBe(reads.busyMessage);
    expect(await reads.getWorkspaceResult(context, '100')).toEqual({
      outcome: 'done',
      analysis: expect.objectContaining({
        people: [expect.objectContaining({ emailStatus: 'pending' })]
      })
    });

    await context.store.write(key, { ...marker, updatedAt: '2026-11-21T12:00:00.000Z' });
    expect(await reads.getPostBusyMessage(context, '100')).toBeNull();
    expect(await reads.getWorkspaceResult(context, '100')).toEqual({
      outcome: 'done',
      analysis: expect.objectContaining({
        people: [expect.objectContaining({ emailStatus: 'notFound' })]
      })
    });
  });
});
