import 'server-only';
import { WORKSPACE_CONFIG } from '../../lib/lurkaConfig';
import { checkIsRunStale } from '../../lib/reading';
import { zodSavedWorkspaceRead, zodWorkspaceRunStatus } from '../../lib/validators';
import type { StoredWorkspaceRun, WorkspaceRunState } from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/**
 * Where a signed-in read's state lives in the result store: its progress while it runs, why it
 * failed, then a marker naming the saved read. Its people live in the workspace model only.
 */
export const workspaceKey = (workspaceUuid: string, postID: string) =>
  `workspace:${workspaceUuid}:${postID}`;

function parseWorkspaceRun(value: unknown): WorkspaceRunState | null {
  if (value === null || value === undefined) return null;
  const status = zodWorkspaceRunStatus.safeParse(value);
  if (status.success === false) return { status: 'outdated' };
  if (status.data.status !== 'saved') return value as StoredWorkspaceRun;
  const saved = zodSavedWorkspaceRead.safeParse(value);
  return saved.success === true ? saved.data : { status: 'outdated' };
}

/** The state of several reads in one round trip, in the order of `keys`. */
export async function getWorkspaceRuns(
  store: ResultStore,
  keys: string[]
): Promise<(WorkspaceRunState | null)[]> {
  if (keys.length === 0) return [];
  const values = await store.getMany<unknown>(keys);
  return values.map(parseWorkspaceRun);
}

export async function getWorkspaceRun(
  store: ResultStore,
  key: string
): Promise<WorkspaceRunState | null> {
  return parseWorkspaceRun(await store.get<unknown>(key));
}

function getAge(at: string, now: number): number {
  return now - new Date(at).getTime();
}

/** A read in progress that has not died with its instance. */
export function checkIsReading(run: WorkspaceRunState | null, now: number): boolean {
  return run !== null && run.status === 'running' && checkIsRunStale(run, now) === false;
}

/** Work emails are still being looked up for this post by a live instance. */
export function checkIsFindingEmails(run: WorkspaceRunState | null, now: number): boolean {
  return (
    run !== null &&
    run.status === 'saved' &&
    run.isFindingEmails === true &&
    getAge(run.updatedAt, now) < WORKSPACE_CONFIG.emailLookupStaleMilliseconds
  );
}

/**
 * The read was saved so recently, or is still having emails looked up, that the model may not
 * return all of its rows and values yet: it counts as answered, and its pending lookups as live.
 */
export function checkIsSettling(
  run: WorkspaceRunState | null,
  judgedAt: string,
  now: number
): boolean {
  if (run === null || run.status !== 'saved' || run.judgedAt !== judgedAt) return false;
  return (
    checkIsFindingEmails(run, now) === true ||
    getAge(run.updatedAt, now) < WORKSPACE_CONFIG.recentWriteMilliseconds
  );
}

/** A failure still worth telling; an older one lets the post start again as new. */
export function checkIsRecentFailure(run: WorkspaceRunState | null, now: number): boolean {
  return (
    run !== null &&
    run.status === 'failed' &&
    getAge(run.failedAt, now) < WORKSPACE_CONFIG.failureMilliseconds
  );
}

/**
 * Whether the key can go once the read shows from the model: a settled marker, an old failure,
 * or a whole analysis an older Lurka kept, which must not stay in the store.
 */
export function checkIsDisposable(
  run: WorkspaceRunState | null,
  judgedAt: string,
  now: number
): boolean {
  if (run === null) return false;
  if (run.status === 'outdated') return true;
  if (run.status === 'saved') return checkIsSettling(run, judgedAt, now) === false;
  if (run.status === 'failed') return checkIsRecentFailure(run, now) === false;
  return false;
}
