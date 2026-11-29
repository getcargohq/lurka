import type { PostCard, PostSummary, ReadFailure, ReadProgress } from './analysis';

/** A read in progress, as its page polls it: the post and how far along, never a person. */
export type RunningRead = {
  status: 'running';
  startedAt: string;
  post: PostCard | null;
  progress: ReadProgress | null;
};

export type FailedRead = {
  status: 'failed';
  reason: ReadFailure;
  message: string;
  failedAt: string;
};

export type StoredRun<Result> = RunningRead | { status: 'done'; result: Result } | FailedRead;

/** A public read waits in line until a slot in the hosted workspace and the day's budget allow. */
export type StoredPublicRun = StoredRun<PostSummary> | { status: 'queued'; queuedAt: string };

/**
 * A signed-in read once its rows are in the workspace model: which read they are, and whether
 * work emails are still being looked up for it. It names nobody; the people live in the model.
 */
export type SavedWorkspaceRead = {
  status: 'saved';
  judgedAt: string;
  updatedAt: string;
  isFindingEmails: boolean;
};

/** What the result store keeps of a signed-in read: never its people, emails or phones. */
export type StoredWorkspaceRun = RunningRead | FailedRead | SavedWorkspaceRead;

/**
 * A stored value from before signed-in reads lived in the model only, which held the whole
 * analysis. It is never written; it is read only to be removed.
 */
export type WorkspaceRunState = StoredWorkspaceRun | { status: 'outdated' };

/** Who asked for a public read: a visitor on the site, or the reply bot, which has no visitor cap. */
export type PublicReadSource = 'visitor' | 'bot';

/** Where a queued public read stands: its place from 1, and whether today's budget is spent. */
export type PublicQueueLine = { place: number; isBudgetSpent: boolean };

export type PublicStart =
  | { outcome: 'started' }
  | { outcome: 'answered' }
  | { outcome: 'queued'; place: number }
  | { outcome: 'refused'; message: string };
