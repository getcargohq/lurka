import 'server-only';
import { refresh } from 'next/cache';
import { cookies } from 'next/headers';
import { normalizeError } from '../../lib/errors';
import type { CargoAction, ServerActionResult } from '../../types';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { RequestProblemError } from '../data/live/errors';
import { openCargoSession } from '../data/session';

const accessErrorMessage =
  "You don't have access to this data. Sign in again, or pick another workspace.";

const accessDeniedStatuses = [401, 403];

export async function runCargoAction<Data>({
  run,
  messages,
  refreshesPage
}: CargoAction<Data>): Promise<ServerActionResult<Data>> {
  try {
    const session = await openCargoSession();
    const data = await run(session.client);
    const cookieStore = await cookies();
    for (const cookie of session.getResponseCookies()) cookieStore.set(cookie);
    if (data === null) return { isOk: false, message: messages.missing };
    if (refreshesPage === true) refresh();
    return { isOk: true, data, message: messages.success };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

export function describeActionError(error: unknown): string {
  if (
    error instanceof AccessRefusedError ||
    error instanceof WorkspaceNotPickedError ||
    error instanceof RequestProblemError
  ) {
    return error.message;
  }
  console.error(normalizeError(error));
  return isAccessDenied(error) === true ? accessErrorMessage : normalizeError(error);
}

function isAccessDenied(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || 'status' in error === false) return false;
  return typeof error.status === 'number' && accessDeniedStatuses.includes(error.status);
}
