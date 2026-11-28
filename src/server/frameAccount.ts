import 'server-only';
import { chooseSignInPath } from '../lib/routes';
import type { FrameAccount } from '../types';
import { getViewer } from './data/viewer';
import { isTestFixtures } from './fixturesMode';

/** The header's account part, for a page whose sign-in should come back to `returnTo`. */
export async function getFrameAccount(returnTo: string): Promise<FrameAccount> {
  const viewer = await getViewer();
  if (viewer.outcome === 'signedOut') {
    return { isSignedIn: false, signInHref: chooseSignInPath(isTestFixtures(), returnTo) };
  }
  return { isSignedIn: true };
}
