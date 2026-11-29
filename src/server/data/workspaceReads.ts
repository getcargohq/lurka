import 'server-only';
import type { Api } from '@cargo-ai/api';
import { buildBoard } from '../../lib/board';
import { buildAnalysisFromRead, mergeReadPosts, settlePendingEmails } from '../../lib/readPosts';
import { applyRecentContacts } from '../../lib/recentContacts';
import type { Board, ReadPost, WorkspaceResult } from '../../types';
import {
  forgetReadPost,
  getDeletedPosts,
  getReadPosts as getStoredReadPosts,
  postsLimit,
  rememberDeletedPost
} from './live/appMeta';
import { getModelReadPosts } from './live/engagerPosts';
import { getReadsEngagers, removePostEngagers } from './live/engagerRecords';
import {
  forgetRecentRead,
  getRecentContacts,
  getRecentReadPeople
} from './recentWrites/recentWrites';
import { describeRunError } from './runState';
import type { LoadedRead, WorkspaceContext } from './workspaceReads.types';
import {
  checkIsDisposable,
  checkIsFindingEmails,
  checkIsReading,
  checkIsRecentFailure,
  checkIsSettling,
  getWorkspaceRun,
  getWorkspaceRuns,
  workspaceKey
} from './workspaceRuns';

/**
 * The app's own posts list, plus the posts the command line saved, which only the workspace
 * model holds. When the model cannot be read, the app's own list still shows.
 */
export async function listReadPosts(api: Api): Promise<ReadPost[]> {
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

/**
 * Each read's people, from the model in one query, with what this app wrote since overlaid:
 * the rows of a read just saved, while the model returns fewer, and the contacts just found.
 */
export async function loadReads(
  context: WorkspaceContext,
  entries: ReadPost[]
): Promise<LoadedRead[]> {
  if (entries.length === 0) return [];
  const { workspaceUuid } = context;
  const [rowsByPost, runs] = await Promise.all([
    getReadsEngagers(
      context.api,
      entries.map((entry) => ({
        postID: entry.post.postID,
        judgedAt: entry.judgedAt,
        peopleCount: entry.peopleCount
      }))
    ),
    getWorkspaceRuns(
      context.store,
      entries.map((entry) => workspaceKey(workspaceUuid, entry.post.postID))
    )
  ]);
  const now = context.getNow();
  const contacts = [...getRecentContacts(workspaceUuid, now), ...context.cookieContacts];
  return entries.map((entry, index) => {
    const run = runs[index] !== undefined ? runs[index] : null;
    const read = { postID: entry.post.postID, judgedAt: entry.judgedAt };
    const modelPeople = rowsByPost.get(read.postID);
    const fromModel = modelPeople !== undefined ? modelPeople : [];
    const justWritten = getRecentReadPeople(workspaceUuid, read, now);
    const people = applyRecentContacts(
      justWritten.length > fromModel.length ? justWritten : fromModel,
      contacts
    );
    const settled =
      checkIsSettling(run, entry.judgedAt, now) === true ? people : settlePendingEmails(people);
    return { entry, run, analysis: buildAnalysisFromRead(entry, settled) };
  });
}

function findEntry(entries: ReadPost[], postID: string): ReadPost | undefined {
  return entries.find((entry) => entry.post.postID === postID);
}

/**
 * A read just saved whose rows the model does not return yet: still at its last step, so the
 * page keeps polling instead of offering to read it again.
 */
function buildSettlingResult(entry: ReadPost, startedAt: string): WorkspaceResult {
  return {
    outcome: 'running',
    startedAt,
    post: entry.post,
    progress: {
      stage: 'answer',
      peopleCount: entry.peopleCount,
      sortedCount: entry.peopleCount,
      candidateCount: 0,
      checkedCount: 0,
      buyerCount: entry.buyerCount,
      setAsideCount: 0,
      feed: []
    }
  };
}

/** One post: running from the store, finished from the model, or failed for a while. */
export async function getWorkspaceResult(
  context: WorkspaceContext,
  postID: string
): Promise<WorkspaceResult> {
  const key = workspaceKey(context.workspaceUuid, postID);
  const entry = findEntry(await context.getReadPosts(), postID);
  const [loaded] = entry !== undefined ? await loadReads(context, [entry]) : [];
  const run = loaded !== undefined ? loaded.run : await getWorkspaceRun(context.store, key);
  const now = context.getNow();
  if (run !== null && run.status === 'running') {
    return { outcome: 'running', startedAt: run.startedAt, post: run.post, progress: run.progress };
  }
  if (loaded !== undefined && loaded.analysis !== null) {
    if (checkIsDisposable(run, loaded.entry.judgedAt, now) === true) {
      await context.store.remove(key);
    }
    return { outcome: 'done', analysis: loaded.analysis };
  }
  if (loaded !== undefined && run !== null && run.status === 'saved') {
    if (checkIsSettling(run, loaded.entry.judgedAt, now) === true) {
      return buildSettlingResult(loaded.entry, run.updatedAt);
    }
  }
  if (run !== null && run.status === 'failed' && checkIsRecentFailure(run, now) === true) {
    return { outcome: 'failed', message: run.message };
  }
  return { outcome: 'notRead' };
}

/** The board: everyone who could buy across every post read, warmest first. */
export async function getWorkspaceBoard(context: WorkspaceContext): Promise<Board> {
  const loaded = await loadReads(context, await context.getReadPosts());
  const analyses = loaded.flatMap((read) => (read.analysis !== null ? [read.analysis] : []));
  const savingPostIDs = loaded
    .filter(
      (read) =>
        read.entry.peopleCount > 0 && (read.analysis === null || read.analysis.people.length === 0)
    )
    .map((read) => read.entry.post.postID);
  return { ...buildBoard(analyses, context.getNow()), savingPostIDs };
}

const readingMessage = 'This post is still being read. Try again when it is done.';

export const busyMessage =
  'Work emails are still being looked up for this post. Try again in a minute.';

/**
 * Why a post cannot be read again or deleted right now, or null when it can. While buyers'
 * emails are looked up, the background read still writes the post's rows, so it waits for it.
 */
export async function getPostBusyMessage(
  context: WorkspaceContext,
  postID: string
): Promise<string | null> {
  const run = await getWorkspaceRun(context.store, workspaceKey(context.workspaceUuid, postID));
  const now = context.getNow();
  if (checkIsReading(run, now) === true) return readingMessage;
  if (checkIsFindingEmails(run, now) === true) return busyMessage;
  return null;
}

/**
 * Deletes a post from the user's workspace: it leaves Posts, its people leave People unless
 * another post has them, and its rows leave the workspace model. Contacts found stay on the
 * people's other posts.
 */
export async function deleteWorkspacePost(
  context: WorkspaceContext,
  postID: string
): Promise<void> {
  const { api } = context;
  // The model rows go first: if that fails, the post is still listed and can be deleted again.
  await removePostEngagers(api, postID);
  await rememberDeletedPost(api, postID);
  await forgetReadPost(api, postID);
  forgetRecentRead(context.workspaceUuid, postID);
  await context.store.remove(workspaceKey(context.workspaceUuid, postID));
}
