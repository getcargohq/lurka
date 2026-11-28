import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getCargoUser } from '../cargo/auth';
import { getCurrent, isWorkspaceSetUp } from '../cargo/current';

export const demoSignedInCookie = 'realreach-demo-signed-in';

/**
 * Who is looking: signed out, signed in but with no workspace ready yet, or ready. On demo
 * data "signing in" is a cookie, so the unlocked list can be seen without Cargo.
 */
export type Viewer =
  | { outcome: 'signedOut'; isDemo: boolean }
  | { outcome: 'needsWorkspace'; firstName: string }
  | { outcome: 'ready'; firstName: string; isDemo: boolean };

export const getViewer = cache(async (): Promise<Viewer> => {
  const current = await getCurrent();
  if (current.outcome === 'demo') {
    const cookieStore = await cookies();
    return cookieStore.get(demoSignedInCookie) !== undefined
      ? { outcome: 'ready', firstName: 'Demo', isDemo: true }
      : { outcome: 'signedOut', isDemo: true };
  }
  if (current.outcome === 'signedOut') return { outcome: 'signedOut', isDemo: false };
  const user = await getCargoUser();
  const firstName = user !== undefined ? user.firstName : '';
  if ((await isWorkspaceSetUp()) === false) return { outcome: 'needsWorkspace', firstName };
  return { outcome: 'ready', firstName, isDemo: false };
});
