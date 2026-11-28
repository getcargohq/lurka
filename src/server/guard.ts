import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appPostsPath, buildOnboardingPath, chooseSignInPath, getReturnPath } from '../lib/routes';
import { getViewer } from './data/viewer';
import { isDemo } from './mode';
import { requestPathHeader } from './requestPath';

/**
 * The app is for someone signed in with a workspace ready: anyone else goes to sign in, or
 * to pick a workspace, and comes back to the page they asked for.
 */
export async function requireReadyViewer(): Promise<void> {
  const viewer = await getViewer();
  if (viewer.outcome === 'ready') return;
  const requestHeaders = await headers();
  const asked = requestHeaders.get(requestPathHeader);
  const returnTo = asked !== null ? getReturnPath(asked) : appPostsPath;
  if (viewer.outcome === 'signedOut') redirect(chooseSignInPath(isDemo(), returnTo));
  redirect(buildOnboardingPath(returnTo));
}
