import 'server-only';
import { normalizeError } from '../../lib/errors';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';

const accessErrorMessage =
  "You don't have access to this. Sign in again, or pick another workspace.";

function isAccessDenied(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || 'status' in error === false) return false;
  return error.status === 401 || error.status === 403;
}

export function describeActionError(error: unknown): string {
  if (error instanceof AccessRefusedError || error instanceof WorkspaceNotPickedError) {
    return error.message;
  }
  console.error(normalizeError(error));
  return isAccessDenied(error) === true ? accessErrorMessage : normalizeError(error);
}
