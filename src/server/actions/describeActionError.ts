import 'server-only';
import { normalizeError } from '../../lib/errors';
import { zodErrorStatus } from '../../lib/validators';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';

const ACCESS_ERROR_MESSAGE =
  "You don't have access to this. Sign in again, or pick another workspace.";

export function describeActionError(error: unknown): string {
  if (error instanceof AccessRefusedError || error instanceof WorkspaceNotPickedError) {
    return error.message;
  }
  console.error(normalizeError(error));
  return checkIsAccessDenied(error) === true ? ACCESS_ERROR_MESSAGE : normalizeError(error);
}

function checkIsAccessDenied(error: unknown): boolean {
  const parsed = zodErrorStatus.safeParse(error);
  return parsed.success === true && (parsed.data.status === 401 || parsed.data.status === 403);
}
