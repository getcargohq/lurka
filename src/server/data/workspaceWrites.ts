import 'server-only';
import { PEOPLE_CONFIG } from '../../lib/lurkaConfig';
import { buildRecentContact } from '../../lib/recentContacts';
import { rankBuyers } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  ContactKind,
  JudgedPerson,
  PostAnalysis,
  PostCard,
  ReadKey,
  ReadProgress,
  RecentContact,
  StoredWorkspaceRun
} from '../../types';
import { waitForSystemOfRecord } from '../cargo/waitForSystemOfRecord';
import { markEmailLookups } from '../pipeline/findEmails';
import { PostNotReadableError } from '../pipeline/postNotReadableError';
import { findContactInWorkspace, runEmailLookups, runPipeline } from '../pipeline/runInWorkspace';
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

/**
 * Unlocks a post for the signed-in user, in their own workspace and on their credits. When
 * the public read already sorted everyone for the same "sells to", its people are reused;
 * otherwise the post is read again. Either way the post shows as soon as its rows are written,
 * and the buyers' work emails are looked up after it, filling the board in as each one lands.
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
  const reused =
    publicAnalysis !== null && (wanted === '' || wanted === publicAnalysis.sellsTo)
      ? publicAnalysis
      : null;
  const startedAt = new Date(context.getNow()).toISOString();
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
  }, PROGRESS_GAP_MILLISECONDS);
  context.runInBackground(async () => {
    try {
      const read =
        reused !== null
          ? reused
          : await runPipeline(api, postID, {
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
        reason: error instanceof PostNotReadableError ? 'notReadable' : 'failed',
        message: describeRunError(error),
        failedAt: new Date(context.getNow()).toISOString()
      });
    }
  });
}

function toContactColumns(kind: ContactKind, value: string) {
  const status = value !== '' ? 'found' : 'notFound';
  return kind === 'email'
    ? { email: value, email_status: status }
    : { phone: value, phone_status: status };
}

/**
 * Writes a finished read to the workspace model, its only home, then looks up the buyers'
 * emails and writes each onto their rows. The store keeps a marker naming the read, never a
 * person, and this instance shows the rows and emails from memory until Cargo's reads catch up.
 */
async function saveRead(context: WorkspaceContext, read: PostAnalysis): Promise<void> {
  const { api, store, workspaceUuid } = context;
  const key = workspaceKey(workspaceUuid, read.post.postID);
  const marked = { ...read, people: markEmailLookups(read.people) };
  // Rows written before the system of record exists are lost, so they wait for it.
  await waitForSystemOfRecord(api, workspaceUuid);
  await writeEngagers(api, marked, 'app');
  rememberRecentRead(workspaceUuid, marked, context.getNow());
  await rememberReadPost(api, {
    post: marked.post,
    buyerCount: marked.breakdown.couldBuy,
    peopleCount: marked.counts.people,
    engagedCount: marked.counts.engaged,
    sellsTo: marked.sellsTo,
    judgedAt: marked.judgedAt
  });
  const isFindingEmails = marked.people.some((person) => person.emailStatus === 'pending');
  const writeMarker = (isStillFinding: boolean) =>
    store.write<StoredWorkspaceRun>(key, {
      status: 'saved',
      judgedAt: marked.judgedAt,
      updatedAt: new Date(context.getNow()).toISOString(),
      isFindingEmails: isStillFinding
    });
  await writeMarker(isFindingEmails);
  if (isFindingEmails === false) return;
  const savedRead = { postID: marked.post.postID, judgedAt: marked.judgedAt };
  const rows: { visible: Promise<boolean> | null } = { visible: null };
  await runEmailLookups(api, rankBuyers(marked.people), async (handle, email) => {
    rememberRecentContact(
      buildRecentContact(workspaceUuid, handle, 'email', email, context.getNow()),
      context.getNow()
    );
    await writeMarker(true);
    if (rows.visible === null) {
      rows.visible = waitForReadRows(api, savedRead, marked.people.length);
    }
    await rows.visible;
    await writeContact(context, handle, 'email', email);
  });
  await writeMarker(false);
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
