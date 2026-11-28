import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getCargoUser } from '../cargo/auth';
import { getCurrent, isWorkspaceSetUp } from '../cargo/current';

export const fixtureSignedInCookie = 'lurka-test-signed-in';

/**
 * Who is looking: signed out, signed in but with no workspace ready yet, or ready. On test fixtures
 * data "signing in" is a cookie, so the unlocked list can be seen without Cargo.
 */
export type Viewer =
  | { outcome: 'signedOut'; isFixtures: boolean }
  | { outcome: 'needsWorkspace'; firstName: string }
  | { outcome: 'ready'; firstName: string; isFixtures: boolean };

export const getViewer = cache(async (): Promise<Viewer> => {
  const current = await getCurrent();
  if (current.outcome === 'fixtures') {
    const cookieStore = await cookies();
    return cookieStore.get(fixtureSignedInCookie) !== undefined
      ? { outcome: 'ready', firstName: 'Aurelien', isFixtures: true }
      : { outcome: 'signedOut', isFixtures: true };
  }
  if (current.outcome === 'signedOut') return { outcome: 'signedOut', isFixtures: false };
  const user = await getCargoUser();
  const firstName = user !== undefined ? user.firstName : '';
  if ((await isWorkspaceSetUp()) === false) return { outcome: 'needsWorkspace', firstName };
  return { outcome: 'ready', firstName, isFixtures: false };
});
