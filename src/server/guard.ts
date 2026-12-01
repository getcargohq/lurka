import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  APP_POSTS_PATH,
  buildOnboardingPath,
  chooseSignInPath,
  getReturnPath
} from '../lib/routes';
import { getViewer } from './data/viewer';
import { isTestFixtures } from './fixturesMode';
import { REQUEST_PATH_HEADER } from './requestPath';

/**
 * The app is for someone signed in with a workspace ready: anyone else goes to sign in, or
 * to pick a workspace, and comes back to the page they asked for.
 */
export async function requireReadyViewer(): Promise<void> {
  const viewer = await getViewer();
  if (viewer.outcome === 'ready') return;
  const requestHeaders = await headers();
  const asked = requestHeaders.get(REQUEST_PATH_HEADER);
  const returnTo = asked !== null ? getReturnPath(asked) : APP_POSTS_PATH;
  if (viewer.outcome === 'signedOut') redirect(chooseSignInPath(isTestFixtures(), returnTo));
  redirect(buildOnboardingPath(returnTo));
}
