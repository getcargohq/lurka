import type { PostAnalysis, PostCard, PostSummary, ReadFailure, ReadProgress } from './analysis';

export type StoredRun<Result> =
  | { status: 'running'; startedAt: string; post: PostCard | null; progress: ReadProgress | null }
  | { status: 'done'; result: Result }
  | { status: 'failed'; reason: ReadFailure; message: string; failedAt: string };

/** A public read waits in line until a slot in the hosted workspace and the day's budget allow. */
export type StoredPublicRun = StoredRun<PostSummary> | { status: 'queued'; queuedAt: string };

export type StoredWorkspaceRun = StoredRun<PostAnalysis>;

/** Who asked for a public read: a visitor on the site, or the reply bot, which has no visitor cap. */
export type PublicReadSource = 'visitor' | 'bot';

/** Where a queued public read stands: its place from 1, and whether today's budget is spent. */
export type PublicQueueLine = { place: number; isBudgetSpent: boolean };
