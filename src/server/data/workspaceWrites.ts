import 'server-only';
import { PEOPLE_CONFIG } from '../../lib/lurkaConfig';
import { buildRecentContact } from '../../lib/recentContacts';
import { throttleLatest } from '../../lib/throttle';
import type {
  ContactKind,
  JudgedPerson,
  PostAnalysis,
  PostCard,
  ReadFailure,
  ReadKey,
  ReadProgress,
  RecentContact,
  StoredWorkspaceRun
} from '../../types';
import { checkIsOutOfCredits } from '../cargo/outOfCredits';
import { waitForSystemOfRecord } from '../cargo/waitForSystemOfRecord';
import { PostNotReadableError } from '../pipeline/postNotReadableError';
import { findContactInWorkspace, runPipeline } from '../pipeline/runInWorkspace';
import { getDefaultSellsTo, rememberReadPost } from './live/appMeta';
import { updateEngagerContact, waitForReadRows, writeEngagers } from './live/engagerRecords';
import { getPublicAnalysis } from './publicResults';
import { rememberRecentContact, rememberRecentRead } from './recentWrites/recentWrites';
import { describeRunError } from './runState';
import { BUSY_MESSAGE, loadReads } from './workspaceReads';
import type { ContactLookupResult, WorkspaceContext } from './workspaceReads.types';
import {
  checkIsFindingEmails,
  checkIsReading,
  checkIsSettling,
  getWorkspaceRun,
  workspaceKey
} from './workspaceRuns';

const PROGRESS_GAP_MILLISECONDS = 1000;
/** How recent a public read must be for an unlock to reuse it, free, instead of reading again. */
const REUSE_MAX_AGE_MILLISECONDS = 60 * 60 * 1000;

/**
 * Unlocks a post for the signed-in user, in their own workspace. When the public read sorted
 * everyone for the same "sells to" less than an hour ago, its people are written to the
 * workspace before this returns, free, so the post opens answered; otherwise the post is read
 * again on the user's credits. Emails and phones are looked up only when the user asks.
 */
export async function startWorkspaceRead(
  context: WorkspaceContext,
  postID: string,
  sellsTo: string | null,
  isFresh: boolean
): Promise<void> {
  const { api, store } = context;
  const key = workspaceKey(context.workspaceUuid, postID);
  const run = await getWorkspaceRun(store, key);
  if (checkIsReading(run, context.getNow()) === true) return;
  const entry = (await context.getReadPosts()).find(
    (candidate) => candidate.post.postID === postID
  );
  const [loaded] = entry !== undefined ? await loadReads(context, [entry]) : [];
  const isAnswered =
    loaded !== undefined &&
    (loaded.analysis !== null ||
      checkIsSettling(loaded.run, loaded.entry.judgedAt, context.getNow()) === true);
  const previous = loaded !== undefined ? loaded.entry.sellsTo : '';
  const kept = isFresh === true ? previous : '';
  const saved = kept === '' && sellsTo === null ? await getDefaultSellsTo(api) : '';
  const unsaid = kept !== '' ? kept : saved;
  const wanted = sellsTo !== null ? sellsTo.trim() : unsaid;
  const isNewSellsTo = isAnswered === true && wanted !== '' && wanted !== previous;
  if (isAnswered === true && isNewSellsTo === false && isFresh === false) return;
  const publicAnalysis = isFresh === true ? null : await getPublicAnalysis(postID);
  const isRecent =
    publicAnalysis !== null &&
    context.getNow() - Date.parse(publicAnalysis.judgedAt) < REUSE_MAX_AGE_MILLISECONDS;
  const reused =
    publicAnalysis !== null &&
    isRecent === true &&
    (wanted === '' || wanted === publicAnalysis.sellsTo)
      ? publicAnalysis
      : null;
  if (reused !== null) {
    await saveRead(context, reused);
    return;
  }
  const startedAt = new Date(context.getNow()).toISOString();
  const running: { isFinished: boolean; post: PostCard | null } = {
    isFinished: false,
    post: null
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
  }, PROGRESS_GAP_MILLISECONDS);
  context.runInBackground(async () => {
    try {
      const read = await runPipeline(api, postID, {
        sellsTo: wanted !== '' ? wanted : null,
        shouldParaphrase: false,
        sortCap: PEOPLE_CONFIG.workspaceSortCap,
        sortMilliseconds: PEOPLE_CONFIG.sortMilliseconds,
        onProgress: writeProgress,
        onPost: (post) => {
          running.post = post;
        }
      });
      running.isFinished = true;
      await saveRead(context, read);
    } catch (error) {
      running.isFinished = true;
      await store.write<StoredWorkspaceRun>(key, {
        status: 'failed',
        reason: getReadFailure(error),
        message:
          checkIsOutOfCredits(error) === true ? OUT_OF_CREDITS_MESSAGE : describeRunError(error),
        failedAt: new Date(context.getNow()).toISOString()
      });
    }
  });
}

const OUT_OF_CREDITS_MESSAGE =
  'Your workspace has no credits left to read this post. Buy credits, then open it again.';

function getReadFailure(error: unknown): ReadFailure {
  if (error instanceof PostNotReadableError) return 'notReadable';
  return checkIsOutOfCredits(error) === true ? 'noCredits' : 'failed';
}

function toContactColumns(kind: ContactKind, value: string) {
  const status = value !== '' ? 'found' : 'notFound';
  return kind === 'email'
    ? { email: value, email_status: status }
    : { phone: value, phone_status: status };
}

/**
 * Writes a finished read to the workspace model, its only home. The store keeps a marker naming
 * the read, never a person, and this instance shows the rows from memory until Cargo's reads
 * catch up. Nobody's email or phone is looked up here: only when the user asks.
 */
async function saveRead(context: WorkspaceContext, read: PostAnalysis): Promise<void> {
  const { api, store, workspaceUuid } = context;
  const key = workspaceKey(workspaceUuid, read.post.postID);
  // Rows written before the system of record exists are lost, so they wait for it.
  await waitForSystemOfRecord(api, workspaceUuid);
  await writeEngagers(api, read, 'app');
  rememberRecentRead(workspaceUuid, read, context.getNow());
  await rememberReadPost(api, {
    post: read.post,
    buyerCount: read.breakdown.couldBuy,
    peopleCount: read.counts.people,
    engagedCount: read.counts.engaged,
    sellsTo: read.sellsTo,
    judgedAt: read.judgedAt
  });
  await store.write<StoredWorkspaceRun>(key, {
    status: 'saved',
    judgedAt: read.judgedAt,
    updatedAt: new Date(context.getNow()).toISOString(),
    isFindingEmails: false
  });
}

/** Writes a contact onto every row of the person, and keeps showing it until reads return it. */
async function writeContact(
  context: WorkspaceContext,
  handle: string,
  kind: ContactKind,
  value: string
): Promise<void> {
  await updateEngagerContact(context.api, handle, toContactColumns(kind, value)).catch(
    (error: unknown) =>
      console.error(`A contact was not written to the workspace: ${describeRunError(error)}`)
  );
  rememberRecentContact(
    buildRecentContact(context.workspaceUuid, handle, kind, value, context.getNow()),
    context.getNow()
  );
}

/**
 * Looks up one person's email or phone when the user asks, then writes the answer onto every
 * row of theirs in the workspace model, so every post and the board show it. Until Cargo's
 * reads return it, the answer shows from this instance's memory and the browser's cookie.
 */
export async function lookUpContact(
  context: WorkspaceContext,
  handle: string,
  kind: ContactKind
): Promise<ContactLookupResult> {
  const now = context.getNow();
  const loaded = (await loadReads(context, await context.getReadPosts())).filter(
    (read) =>
      read.analysis !== null &&
      read.analysis.people.some((judged) => judged.handle === handle) === true
  );
  const person = loaded
    .flatMap((read) => (read.analysis !== null ? read.analysis.people : []))
    .find((judged: JudgedPerson) => judged.handle === handle);
  if (person === undefined) {
    return {
      lookup: { outcome: 'refused', message: 'This person is not on your posts.' },
      recent: null
    };
  }
  if (loaded.some((read) => checkIsFindingEmails(read.run, now) === true) === true) {
    return { lookup: { outcome: 'refused', message: BUSY_MESSAGE }, recent: null };
  }
  const answer = await findContactInWorkspace(context.api, person, kind);
  if (answer.outcome === 'notEligible') {
    return { lookup: { outcome: 'refused', message: answer.message }, recent: null };
  }
  const value = answer.outcome === 'found' ? answer.value : '';
  const recent: RecentContact = buildRecentContact(
    context.workspaceUuid,
    handle,
    kind,
    value,
    context.getNow()
  );
  rememberRecentContact(recent, context.getNow());
  // An update finds its rows with a query: rows of a read saved moments ago are waited for.
  const settling: { read: ReadKey; rowCount: number }[] = loaded
    .filter((read) => checkIsSettling(read.run, read.entry.judgedAt, now) === true)
    .map(({ entry }) => ({
      read: { postID: entry.post.postID, judgedAt: entry.judgedAt },
      rowCount: entry.peopleCount
    }));
  context.runInBackground(async () => {
    for (const { read, rowCount } of settling) {
      await waitForReadRows(context.api, read, rowCount);
    }
    await writeContact(context, handle, kind, value);
  });
  return { lookup: answer, recent };
}
