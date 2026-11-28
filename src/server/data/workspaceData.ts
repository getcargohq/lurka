import 'server-only';
import type { Api } from '@cargo-ai/api';
import { after } from 'next/server';
import { cache } from 'react';
import { buildSummary } from '../../lib/summary';
import { throttleLatest } from '../../lib/throttle';
import type {
  JudgedPerson,
  PostAnalysis,
  ReadPost,
  ReadProgress,
  StoredWorkspaceRun,
  WorkspaceResult
} from '../../types';
import { getCurrent } from '../cargo/current';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { runEnrichment, runPipeline } from '../pipeline/runInWorkspace';
import { getResultStore } from '../store/fileResultStore';
import { buildExampleAnalysis, examplePostID, exampleReadPost } from './demo/fixture';
import { readReadPosts, rememberReadPost } from './live/appMeta';
import { findCRMConnection, sendBuyersToCRM } from './live/crmContacts';
import { readEngagers, writeEngagers } from './live/engagerRecords';
import { readPublicAnalysis } from './publicResults';
import { canStartRun, describeRunError } from './runState';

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

export const listReadPosts = cache(async (): Promise<ReadPost[]> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') return [exampleReadPost];
  return readReadPosts(workspace.api);
});

function workspaceKey(workspaceUuid: string, postID: string): string {
  return `workspace:${workspaceUuid}:${postID}`;
}

/** A read the result store no longer holds, rebuilt from the model and the posts list. */
async function rebuildFromModel(api: Api, postID: string): Promise<PostAnalysis | null> {
  const readPost = (await readReadPosts(api)).find((entry) => entry.post.postID === postID);
  if (readPost === undefined) return null;
  const people: JudgedPerson[] = await readEngagers(api, postID, readPost.judgedAt);
  if (people.length === 0) return null;
  const summary = buildSummary({
    post: {
      postID,
      text: readPost.post.text,
      createdAt: readPost.post.createdAt,
      likeCount: readPost.post.likeCount,
      repostCount: 0,
      replyCount: 0,
      quoteCount: 0,
      viewCount: readPost.post.viewCount,
      author: {
        userID: '',
        handle: readPost.post.authorHandle,
        name: readPost.post.authorName,
        bio: '',
        location: '',
        followersCount: 0,
        followingCount: 0,
        postCount: 0,
        isVerified: false,
        createdAt: '',
        profileImageURL: '',
        website: ''
      }
    },
    repostCount: people.filter((person) => person.engagements.includes('repost')).length,
    replyCount: people.filter((person) => person.engagements.includes('reply')).length,
    quoteCount: people.filter((person) => person.engagements.includes('quote')).length,
    people,
    sellsTo: readPost.sellsTo,
    judgedAt: new Date(readPost.judgedAt)
  });
  return { ...summary, people };
}

export async function getWorkspaceResult(postID: string): Promise<WorkspaceResult> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') {
    if (postID !== examplePostID) return { outcome: 'notRead' };
    return { outcome: 'done', analysis: buildExampleAnalysis() };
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

/** The durable record: rows in the engagers model and the post in the posts list. */
async function keepInWorkspace(api: Api, analysis: PostAnalysis): Promise<void> {
  try {
    await rememberReadPost(api, {
      post: analysis.post,
      buyerCount: analysis.buyerCount,
      peopleCount: analysis.counts.people,
      sellsTo: analysis.sellsTo,
      judgedAt: analysis.judgedAt
    });
    await writeEngagers(api, analysis);
  } catch (error) {
    console.error(
      `The read finished but was not written to the workspace: ${describeRunError(error)}`
    );
  }
}

const progressGapMilliseconds = 1000;

/**
 * Unlocks the list for the signed-in person, in their own workspace and on their credits.
 * When the public read already judged everyone for the same "sells to", its people are
 * reused and only the buyers' work emails are looked up; an edited line reads the post again.
 */
export async function startWorkspaceRead(postID: string, sellsTo: string | null): Promise<void> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') return;
  const { api, workspaceUuid } = workspace;
  const store = getResultStore();
  const key = workspaceKey(workspaceUuid, postID);
  const existing = await store.read<StoredWorkspaceRun>(key);
  if (existing !== null && canStartRun(existing, Date.now()) === false) {
    if (existing.status === 'running') return;
  }
  const publicAnalysis = await readPublicAnalysis(postID);
  const wanted = sellsTo !== null ? sellsTo.trim() : '';
  const canReuse = publicAnalysis !== null && (wanted === '' || wanted === publicAnalysis.sellsTo);
  const startedAt = new Date().toISOString();
  await store.write<StoredWorkspaceRun>(key, { status: 'running', startedAt, progress: null });
  let isFinished = false;
  const writeProgress = throttleLatest((progress: ReadProgress) => {
    if (isFinished === true) return;
    void store.write<StoredWorkspaceRun>(key, { status: 'running', startedAt, progress });
  }, progressGapMilliseconds);
  after(async () => {
    try {
      const analysis =
        canReuse === true && publicAnalysis !== null
          ? await unlockPublicAnalysis(api, publicAnalysis, writeProgress)
          : await runPipeline(api, postID, {
              sellsTo: wanted !== '' ? wanted : null,
              shouldEnrich: true,
              onProgress: writeProgress
            });
      isFinished = true;
      await store.write<StoredWorkspaceRun>(key, { status: 'done', result: analysis });
      await keepInWorkspace(api, analysis);
    } catch (error) {
      isFinished = true;
      await store.write<StoredWorkspaceRun>(key, {
        status: 'failed',
        message: describeRunError(error),
        failedAt: new Date().toISOString()
      });
    }
  });
}

async function unlockPublicAnalysis(
  api: Api,
  analysis: PostAnalysis,
  onProgress: (progress: ReadProgress) => void
): Promise<PostAnalysis> {
  const peopleCount = analysis.people.length;
  onProgress({ stage: 'emails', peopleCount, judgedCount: peopleCount });
  const people = await runEnrichment(api, analysis.people);
  return { ...analysis, people };
}

/** The CRM buyers can be sent to, by name, or null when none is connected. Demo has HubSpot. */
export async function getCRMName(): Promise<string | null> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') return 'HubSpot';
  const connection = await findCRMConnection(workspace.api);
  if (connection === null) return null;
  return connection.integrationSlug === 'hubspot' ? 'HubSpot' : 'Salesforce';
}

/** Sends a read's buyers with a work email to the CRM. Answers how many were added. */
export async function sendPostBuyersToCRM(postID: string): Promise<number> {
  const result = await getWorkspaceResult(postID);
  if (result.outcome !== 'done') return 0;
  const workspace = await openWorkspace();
  if (workspace.outcome === 'demo') {
    return result.analysis.people.filter(
      (person) => person.isBuyer === true && person.email !== null
    ).length;
  }
  const connection = await findCRMConnection(workspace.api);
  if (connection === null) throw new Error('No CRM is connected to this workspace.');
  return sendBuyersToCRM(workspace.api, connection, result.analysis.people);
}
