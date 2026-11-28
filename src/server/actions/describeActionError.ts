import 'server-only';
import { z } from 'zod';
import { normalizeError } from '../../lib/errors';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';

const accessErrorMessage =
  "You don't have access to this. Sign in again, or pick another workspace.";

const zodStatus = z.object({ status: z.number() });

function checkIsAccessDenied(error: unknown): boolean {
  const parsed = zodStatus.safeParse(error);
  return parsed.success === true && (parsed.data.status === 401 || parsed.data.status === 403);
}

export function describeActionError(error: unknown): string {
  if (error instanceof AccessRefusedError || error instanceof WorkspaceNotPickedError) {
    return error.message;
  }
  console.error(normalizeError(error));
  return checkIsAccessDenied(error) === true ? accessErrorMessage : normalizeError(error);
}
