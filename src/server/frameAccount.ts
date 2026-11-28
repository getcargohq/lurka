import 'server-only';
import { chooseSignInPath, chooseSignOutPath } from '../lib/routes';
import { getViewer } from './data/viewer';
import { isDemo } from './mode';

/** The header's account part, for a page whose sign-in should come back to `returnTo`. */
export async function readFrameAccount(returnTo: string) {
  const viewer = await getViewer();
  if (viewer.outcome === 'signedOut') {
    return { isSignedIn: false as const, signInHref: chooseSignInPath(isDemo(), returnTo) };
  }
  return {
    isSignedIn: true as const,
    firstName: viewer.firstName,
    signOutHref: chooseSignOutPath(isDemo())
  };
}
