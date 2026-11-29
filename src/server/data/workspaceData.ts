import 'server-only';
import type { Api } from '@cargo-ai/api';
import { after } from 'next/server';
import { cache } from 'react';
import { buildBoard } from '../../lib/board';
import { peopleConfig } from '../../lib/lurkaConfig';
import { planRead } from '../../lib/reading';
import { buildAnalysisFromRead, mergeReadPosts } from '../../lib/readPosts';
import { rankBuyers, withEngagedCount } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  Board,
  Credits,
  JudgedPerson,
  PostAnalysis,
  PostCard,
  ReadPost,
  ReadProgress,
  ShellAccount,
  StoredWorkspaceRun,
  WorkspaceResult
} from '../../types';
import { getCargoUser } from '../cargo/auth';
import { getCurrent } from '../cargo/current';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import type { ContactKind } from '../pipeline/findContact';
import { markEmailLookups } from '../pipeline/findEmails';
import { PostNotReadableError } from '../pipeline/pipeline.types';
import { findContactInWorkspace, runEmailLookups, runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/resultStore';
import { fixtureNow, getFixtureAnalysis, getFixtureBoard, getFixtureReadPosts } from './fixtures';
import {
  forgetReadPost,
  getDefaultSellsTo,
  getDeletedPosts,
  getReadPosts as getStoredReadPosts,
  postsLimit,
  rememberDeletedPost,
  rememberReadPost,
  saveDefaultSellsTo
} from './live/appMeta';
import { getCredits } from './live/credits';
import { getModelReadPosts } from './live/engagerPosts';
import {
  getEngagers,
  removePostEngagers,
  updateEngagerContact,
  writeEngagers
} from './live/engagerRecords';
import { getPublicAnalysis } from './publicResults';
import { describeRunError } from './runState';

type Workspace = { outcome: 'fixtures' } | { outcome: 'live'; api: Api; workspaceUuid: string };

async function openWorkspace(): Promise<Workspace> {
  const current = await getCurrent();
  if (current.outcome === 'fixtures') return { outcome: 'fixtures' };
  if (current.outcome === 'signedOut') throw new AccessRefusedError(401, 'Sign in to continue.');
  if (current.outcome === 'notPicked') throw new WorkspaceNotPickedError();
  return {
    outcome: 'live',
    api: current.session.api,
    workspaceUuid: current.session.workspaceUuid
  };
}

/** The clock pages show ages and warmth by: the fixtures' own, so they stay put. */
export async function getNow(): Promise<number> {
  const workspace = await getCurrent();
  return workspace.outcome === 'fixtures' ? fixtureNow : Date.now();
}

/** Every post the user checked, in the app or from the command line, newest first. */
export const getReadPosts = cache(async (): Promise<ReadPost[]> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return getFixtureReadPosts();
  return listReadPosts(workspace.api);
});

/**
 * The app's own posts list, plus the posts the command line saved, which only the workspace
 * model holds. When the model cannot be read, the app's own list still shows.
 */
async function listReadPosts(api: Api): Promise<ReadPost[]> {
  const [appPosts, modelPosts, deletedPosts] = await Promise.all([
    getStoredReadPosts(api),
    getModelReadPosts(api).catch((error: unknown) => {
      console.error(`The workspace model's posts were not read: ${describeRunError(error)}`);
      return [];
    }),
    getDeletedPosts(api)
  ]);
  return mergeReadPosts(appPosts, modelPosts, deletedPosts, postsLimit);
}

const workspaceKey = (workspaceUuid: string, postID: string) =>
  `workspace:${workspaceUuid}:${postID}`;

export async function getWorkspaceResult(postID: string): Promise<WorkspaceResult> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') {
    const analysis = getFixtureAnalysis(postID);
    return analysis !== undefined ? { outcome: 'done', analysis } : { outcome: 'notRead' };
  }
  const run = await getResultStore().read<StoredWorkspaceRun>(
    workspaceKey(workspace.workspaceUuid, postID)
  );
  if (run !== null && run.status === 'running') {
    return {
      outcome: 'running',
      startedAt: run.startedAt,
      post: run.post,
      progress: run.progress
    };
  }
  if (run !== null && run.status === 'done') {
    return { outcome: 'done', analysis: withEngagedCount(run.result) };
  }
  const rebuilt = await rebuildFromModel(workspace.api, postID);
  if (rebuilt !== null) return { outcome: 'done', analysis: rebuilt };
  if (run !== null && run.status === 'failed') return { outcome: 'failed', message: run.message };
  return { outcome: 'notRead' };
}

/** The board: everyone who could buy across every post read, warmest first. */
export const getBoard = cache(async (): Promise<Board> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return getFixtureBoard();
  const posts = await getReadPosts();
  const results = await Promise.all(posts.map((entry) => getWorkspaceResult(entry.post.postID)));
  const analyses = results.flatMap((result) =>
    result.outcome === 'done' ? [result.analysis] : []
  );
  return buildBoard(analyses, Date.now());
});

/** What the sidebar shows: who, which workspace, credits and the two counts. */
export const getShellAccount = cache(async (): Promise<ShellAccount> => {
  const workspace = await openWorkspace();
  const [posts, board] = await Promise.all([getReadPosts(), getBoard()]);
  if (workspace.outcome === 'fixtures') {
    return {
      userName: 'Aurelien',
      workspaceName: 'Cargo',
      isFixtures: true,
      credits: {
        left: 482,
        planRemaining: 82,
        planIncluded: 100,
        additional: 400,
        resetsAt: '2026-12-01T00:00:00.000Z',
        buyURL: 'https://app.getcargo.io'
      },
      postCount: posts.length,
      peopleCount: board.people.length
    };
  }
  const [user, current, credits] = await Promise.all([
    getCargoUser(),
    workspace.api.workspaceManagement.workspace.getCurrent().catch(() => null),
    getCredits(workspace.api, workspace.workspaceUuid)
  ]);
  return {
    userName: user !== undefined ? (user.firstName !== '' ? user.firstName : user.name) : '',
    workspaceName: current !== null ? current.workspace.name : 'Cargo',
    isFixtures: false,
    credits,
    postCount: posts.length,
    peopleCount: board.people.length
  };
});

/**
 * A read the result store does not hold, rebuilt from the model and the posts list: one the
 * store lost, or one the command line saved, which never reached the store.
 */
async function rebuildFromModel(api: Api, postID: string): Promise<PostAnalysis | null> {
  const entry = (await getReadPosts()).find((candidate) => candidate.post.postID === postID);
  if (entry === undefined) return null;
  return buildAnalysisFromRead(entry, await getEngagers(api, postID, entry.judgedAt));
}

const progressGapMilliseconds = 1000;

/**
 * Unlocks a post for the signed-in user, in their own workspace and on their credits. When
 * the public read already sorted everyone for the same "sells to", its people are reused;
 * otherwise the post is read again. Either way the post shows at once, and the buyers' work
 * emails are looked up after it, filling the board in as each one lands.
 */
export async function startWorkspaceRead(
  postID: string,
  sellsTo: string | null,
  isFresh = false
): Promise<void> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return;
  const { api, workspaceUuid } = workspace;
  const store = getResultStore();
  const key = workspaceKey(workspaceUuid, postID);
  const existing = await store.read<StoredWorkspaceRun>(key);
  const kept = isFresh === true ? await getPreviousSellsTo(api, existing, postID) : '';
  const saved = kept === '' && sellsTo === null ? await getDefaultSellsTo(api) : '';
  const unsaid = kept !== '' ? kept : saved;
  const wanted = sellsTo !== null ? sellsTo.trim() : unsaid;
  const isNewSellsTo =
    existing !== null &&
    existing.status === 'done' &&
    wanted !== '' &&
    wanted !== existing.result.sellsTo;
  const plan = planRead(existing, Date.now());
  if (plan === 'running') return;
  if (plan === 'answered' && isNewSellsTo === false && isFresh === false) return;
  if (existing === null && isFresh === false) {
    // A read the command line saved is answered already: opening it again spends nothing.
    const savedRead = await rebuildFromModel(api, postID);
    if (savedRead !== null && (wanted === '' || wanted === savedRead.sellsTo)) return;
  }
  const publicAnalysis = isFresh === true ? null : await getPublicAnalysis(postID);
  const reused =
    publicAnalysis !== null && (wanted === '' || wanted === publicAnalysis.sellsTo)
      ? publicAnalysis
      : null;
  const startedAt = new Date().toISOString();
  const running: { isFinished: boolean; post: PostCard | null } = {
    isFinished: false,
    post: reused !== null ? reused.post : null
  };
  await store.write<StoredWorkspaceRun>(key, {
    status: 'running',
    startedAt,
    post: running.post,
    progress: null
  });
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (running.isFinished === true) return;
    void store.write<StoredWorkspaceRun>(key, {
      status: 'running',
      startedAt,
      post: running.post,
      progress
    });
  }, progressGapMilliseconds);
  after(async () => {
    try {
      const read =
        reused !== null
          ? reused
          : await runPipeline(api, postID, {
              sellsTo: wanted !== '' ? wanted : null,
              shouldParaphrase: false,
              sortCap: peopleConfig.workspaceSortCap,
              sortMilliseconds: peopleConfig.sortMilliseconds,
              onProgress: writeProgress,
              onPost: (post) => {
                running.post = post;
              }
            });
      running.isFinished = true;
      const marked = { ...read, people: markEmailLookups(read.people) };
      const current = { analysis: marked };
      await store.write<StoredWorkspaceRun>(key, { status: 'done', result: marked });
      await rememberReadPost(api, {
        post: marked.post,
        buyerCount: marked.breakdown.couldBuy,
        peopleCount: marked.counts.people,
        engagedCount: marked.counts.engaged,
        sellsTo: marked.sellsTo,
        judgedAt: marked.judgedAt
      });
      await runEmailLookups(api, rankBuyers(marked.people), async (handle, email) => {
        current.analysis = {
          ...current.analysis,
          people: current.analysis.people.map((person) =>
            person.handle === handle
              ? { ...person, email, emailStatus: email !== '' ? 'found' : 'notFound' }
              : person
          )
        };
        await store.write<StoredWorkspaceRun>(key, { status: 'done', result: current.analysis });
      });
      await writeEngagers(api, current.analysis, 'app').catch((error: unknown) =>
        console.error(`The read was not written to the workspace: ${describeRunError(error)}`)
      );
    } catch (error) {
      running.isFinished = true;
      await store.write<StoredWorkspaceRun>(key, {
        status: 'failed',
        reason: error instanceof PostNotReadableError ? 'notReadable' : 'failed',
        message: describeRunError(error),
        failedAt: new Date().toISOString()
      });
    }
  });
}

export type ContactLookup =
  | { outcome: 'found'; value: string }
  | { outcome: 'notFound'; message: string }
  | { outcome: 'refused'; message: string };

/**
 * Looks up one person's email or phone when the user asks, then writes the answer to every post
 * they engaged with, in the result store and the workspace model, so the board shows it.
 */
export async function lookUpContact(handle: string, kind: ContactKind): Promise<ContactLookup> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') {
    return { outcome: 'refused', message: 'Test fixtures look nobody up.' };
  }
  const { api, workspaceUuid } = workspace;
  const store = getResultStore();
  const posts = await getReadPosts();
  // Through getWorkspaceResult, so a read the store lost is rebuilt from the model.
  const results = await Promise.all(
    posts.map(async ({ post }) => ({
      key: workspaceKey(workspaceUuid, post.postID),
      result: await getWorkspaceResult(post.postID)
    }))
  );
  const analyses = results
    .flatMap(({ key, result }) =>
      result.outcome === 'done' ? [{ key, analysis: result.analysis }] : []
    )
    .filter(({ analysis }) => analysis.people.some((judged) => judged.handle === handle));
  const person = analyses.flatMap(({ analysis }) =>
    analysis.people.filter((judged) => judged.handle === handle)
  )[0];
  if (person === undefined)
    return { outcome: 'refused', message: 'This person is not on your posts.' };
  if (analyses.some(({ analysis }) => isFindingEmails(analysis) === true) === true) {
    return { outcome: 'refused', message: busyMessage };
  }
  const answer = await findContactInWorkspace(api, person, kind);
  if (answer.outcome === 'notEligible') return { outcome: 'refused', message: answer.message };
  const value = answer.outcome === 'found' ? answer.value : '';
  const update = (judged: JudgedPerson): JudgedPerson => {
    if (judged.handle !== handle) return judged;
    return kind === 'email'
      ? { ...judged, email: value, emailStatus: value !== '' ? 'found' : 'notFound' }
      : { ...judged, phone: value, phoneStatus: value !== '' ? 'found' : 'notFound' };
  };
  await Promise.all(
    analyses.map(async ({ key, analysis }) => {
      const updated = { ...analysis, people: analysis.people.map(update) };
      await store.write<StoredWorkspaceRun>(key, { status: 'done', result: updated });
    })
  );
  const status = value !== '' ? 'found' : 'notFound';
  await updateEngagerContact(
    api,
    handle,
    kind === 'email'
      ? { email: value, email_status: status }
      : { phone: value, phone_status: status }
  ).catch((error: unknown) =>
    console.error(`A contact was not written to the workspace: ${describeRunError(error)}`)
  );
  return answer.outcome === 'found' ? answer : { outcome: 'notFound', message: answer.message };
}

export type Settings = {
  isFixtures: boolean;
  userName: string;
  email: string;
  workspaceName: string;
  credits: Credits | null;
  sellsTo: string;
};

/** Settings: who is signed in, the workspace and its credits, and what the user sells. */
export async function getSettings(): Promise<Settings> {
  const workspace = await openWorkspace();
  const account = await getShellAccount();
  if (workspace.outcome === 'fixtures') {
    return { ...pickAccount(account), email: 'you@example.com', sellsTo: '' };
  }
  const [user, sellsTo] = await Promise.all([getCargoUser(), getDefaultSellsTo(workspace.api)]);
  return {
    ...pickAccount(account),
    userName: user !== undefined ? user.name : account.userName,
    email: user !== undefined ? user.email : '',
    sellsTo
  };
}

function pickAccount(account: ShellAccount) {
  return {
    isFixtures: account.isFixtures,
    userName: account.userName,
    workspaceName: account.workspaceName,
    credits: account.credits
  };
}

/** Saves what the user sells; empty goes back to a guess from each post. */
export async function setDefaultSellsTo(sellsTo: string): Promise<void> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return;
  await saveDefaultSellsTo(workspace.api, sellsTo.trim());
}

/**
 * Deletes a post from the user's workspace: it leaves Posts, its people leave People unless
 * another post has them, and its rows leave the workspace model. Contacts found stay on the
 * people's other posts.
 */
export async function deleteWorkspacePost(postID: string): Promise<void> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return;
  const { api, workspaceUuid } = workspace;
  // The model rows go first: if that fails, the post is still listed and can be deleted again.
  await removePostEngagers(api, postID);
  await rememberDeletedPost(api, postID);
  await forgetReadPost(api, postID);
  await getResultStore().remove(workspaceKey(workspaceUuid, postID));
}

/** Why a post cannot be read again or deleted right now, or null when it can. */
export async function getPostBusyMessage(postID: string): Promise<string | null> {
  const result = await getWorkspaceResult(postID);
  if (result.outcome === 'running')
    return 'This post is still being read. Try again when it is done.';
  if (result.outcome === 'done' && isFindingEmails(result.analysis) === true) return busyMessage;
  return null;
}

const busyMessage = 'Work emails are still being looked up for this post. Try again in a minute.';

/**
 * While buyers' emails are looked up, the background read still writes this post: another
 * write then would be overwritten, so reading again, deleting and lookups wait for it.
 */
function isFindingEmails(analysis: PostAnalysis): boolean {
  return analysis.people.some((person) => person.emailStatus === 'pending');
}

/** The "sells to" a post was last sorted for: the store's, else the posts list's. */
async function getPreviousSellsTo(
  api: Api,
  existing: StoredWorkspaceRun | null,
  postID: string
): Promise<string> {
  if (existing !== null && existing.status === 'done') return existing.result.sellsTo;
  const entry = (await listReadPosts(api)).find((candidate) => candidate.post.postID === postID);
  return entry !== undefined ? entry.sellsTo : '';
}
