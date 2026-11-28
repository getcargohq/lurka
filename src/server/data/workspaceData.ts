import 'server-only';
import type { Api } from '@cargo-ai/api';
import { after } from 'next/server';
import { cache } from 'react';
import { buildBoard } from '../../lib/board';
import { planRead } from '../../lib/reading';
import { countBreakdown, rankBuyers } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  Board,
  PostAnalysis,
  ReadPost,
  ReadProgress,
  ShellAccount,
  StoredWorkspaceRun,
  WorkspaceResult
} from '../../types';
import { getCargoUser } from '../cargo/auth';
import { getCurrent } from '../cargo/current';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { markEmailLookups } from '../pipeline/findEmails';
import { PostNotReadableError } from '../pipeline/pipeline.types';
import { runEmailLookups, runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/fileResultStore';
import { demoNow, getDemoAnalysis, getDemoBoard, getDemoReadPosts } from './demo';
import { getReadPosts as getStoredReadPosts, rememberReadPost } from './live/appMeta';
import { getCredits } from './live/credits';
import { getEngagers, writeEngagers } from './live/engagerRecords';
import { getPublicAnalysis } from './publicResults';
import { describeRunError } from './runState';

type Workspace = { outcome: 'demo' } | { outcome: 'live'; api: Api; workspaceUuid: string };

async function openWorkspace(): Promise<Workspace> {
  const current = await getCurrent();
  if (current.outcome === 'demo') return { outcome: 'demo' };
  if (current.outcome === 'signedOut') throw new AccessRefusedError(401, 'Sign in to continue.');
  if (current.outcome === 'notPicked') throw new WorkspaceNotPickedError();
  return {
    outcome: 'live',
    api: current.session.api,
    workspaceUuid: current.session.workspaceUuid
  };
}

/** The clock pages show ages and warmth by: the demo's own, so its sample data stays put. */
export async function getNow(): Promise<number> {
  const workspace = await getCurrent();
  return workspace.outcome === 'demo' ? demoNow : Date.now();
}

/** Every post the user checked, newest first. */
export const getReadPosts = cache(async (): Promise<ReadPost[]> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') return getDemoReadPosts();
  return getStoredReadPosts(workspace.api);
});

const workspaceKey = (workspaceUuid: string, postID: string) =>
  `workspace:${workspaceUuid}:${postID}`;

export async function getWorkspaceResult(postID: string): Promise<WorkspaceResult> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') {
    const analysis = getDemoAnalysis(postID);
    return analysis !== undefined ? { outcome: 'done', analysis } : { outcome: 'notRead' };
  }
  const run = await getResultStore().read<StoredWorkspaceRun>(
    workspaceKey(workspace.workspaceUuid, postID)
  );
  if (run !== null && run.status === 'running') {
    return { outcome: 'running', startedAt: run.startedAt, progress: run.progress };
  }
  if (run !== null && run.status === 'done') return { outcome: 'done', analysis: run.result };
  const rebuilt = await rebuildFromModel(workspace.api, postID);
  if (rebuilt !== null) return { outcome: 'done', analysis: rebuilt };
  if (run !== null && run.status === 'failed') return { outcome: 'failed', message: run.message };
  return { outcome: 'notRead' };
}

/** The board: everyone who could buy across every post read, warmest first. */
export const getBoard = cache(async (): Promise<Board> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') return getDemoBoard();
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
  if (workspace.outcome === 'demo') {
    return {
      userName: 'Aurelien',
      workspaceName: 'Cargo',
      isDemo: true,
      credits: { left: 482, buyURL: 'https://app.getcargo.io' },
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
    isDemo: false,
    credits,
    postCount: posts.length,
    peopleCount: board.people.length
  };
});

/** A read the result store no longer holds, rebuilt from the model and the posts list. */
async function rebuildFromModel(api: Api, postID: string): Promise<PostAnalysis | null> {
  const entry = (await getStoredReadPosts(api)).find((entry) => entry.post.postID === postID);
  if (entry === undefined) return null;
  const people = await getEngagers(api, postID, entry.judgedAt);
  if (people.length === 0) return null;
  return {
    post: entry.post,
    counts: {
      reposts: entry.post.repostCount,
      replies: entry.post.replyCount,
      quotes: entry.post.quoteCount,
      people: people.length
    },
    breakdown: countBreakdown(people),
    previews: [],
    sellsTo: entry.sellsTo,
    judgedAt: entry.judgedAt,
    people,
    creditsUsed: 0
  };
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
  if (workspace.outcome === 'demo') return;
  const { api, workspaceUuid } = workspace;
  const store = getResultStore();
  const key = workspaceKey(workspaceUuid, postID);
  const existing = await store.read<StoredWorkspaceRun>(key);
  const kept =
    isFresh === true && existing !== null && existing.status === 'done'
      ? existing.result.sellsTo
      : '';
  const wanted = sellsTo !== null ? sellsTo.trim() : kept;
  const isNewSellsTo =
    existing !== null &&
    existing.status === 'done' &&
    wanted !== '' &&
    wanted !== existing.result.sellsTo;
  const plan = planRead(existing, Date.now());
  if (plan === 'running') return;
  if (plan === 'answered' && isNewSellsTo === false && isFresh === false) return;
  const publicAnalysis = isFresh === true ? null : await getPublicAnalysis(postID);
  const reused =
    publicAnalysis !== null && (wanted === '' || wanted === publicAnalysis.sellsTo)
      ? publicAnalysis
      : null;
  const startedAt = new Date().toISOString();
  const running = { isFinished: false };
  await store.write<StoredWorkspaceRun>(key, {
    status: 'running',
    startedAt,
    post: reused !== null ? reused.post : null,
    progress: null
  });
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (running.isFinished === true) return;
    void store.write<StoredWorkspaceRun>(key, {
      status: 'running',
      startedAt,
      post: null,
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
              onProgress: writeProgress
            });
      running.isFinished = true;
      const marked = { ...read, people: markEmailLookups(read.people) };
      const current = { analysis: marked };
      await store.write<StoredWorkspaceRun>(key, { status: 'done', result: marked });
      await rememberReadPost(api, {
        post: marked.post,
        buyerCount: marked.breakdown.couldBuy,
        peopleCount: marked.counts.people,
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
      await writeEngagers(api, current.analysis).catch((error: unknown) =>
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
