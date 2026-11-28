import type { PostAnalysis, PostCard, PostSummary, ReadFailure, ReadProgress } from './analysis';

export type StoredRun<Result> =
  | { status: 'running'; startedAt: string; post: PostCard | null; progress: ReadProgress | null }
  | { status: 'done'; result: Result }
  | { status: 'failed'; reason: ReadFailure; message: string; failedAt: string };

export type StoredPublicRun = StoredRun<PostSummary>;

export type StoredWorkspaceRun = StoredRun<PostAnalysis>;
