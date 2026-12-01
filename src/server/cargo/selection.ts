import 'server-only';
import { cookies } from 'next/headers';
import { WORKSPACE_COOKIE } from './workspaceCookie';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 365
} as const;

export async function getSelectedWorkspaceUuid(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const workspace = cookieStore.get(WORKSPACE_COOKIE);
  return workspace === undefined ? undefined : workspace.value;
}

export async function selectWorkspace(workspaceUuid: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(WORKSPACE_COOKIE, workspaceUuid, COOKIE_OPTIONS);
}
