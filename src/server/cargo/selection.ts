import 'server-only';
import { cookies } from 'next/headers';
import { workspaceCookie } from './workspaceCookie';

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 365
} as const;

export async function getSelectedWorkspaceUuid(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const workspace = cookieStore.get(workspaceCookie);
  return workspace === undefined ? undefined : workspace.value;
}

export async function selectWorkspace(workspaceUuid: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(workspaceCookie, workspaceUuid, cookieOptions);
}
