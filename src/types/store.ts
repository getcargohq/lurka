import type { PostAnalysis, PostSummary, ReadProgress } from './analysis';

export type StoredRun<Result> =
  | { status: 'running'; startedAt: string; progress: ReadProgress | null }
  | { status: 'done'; result: Result }
  | { status: 'failed'; message: string; failedAt: string };

export type StoredPublicRun = StoredRun<PostSummary>;

export type StoredWorkspaceRun = StoredRun<PostAnalysis>;
