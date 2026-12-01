import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import type { Viewer } from '../../types';
import { getCargoUser } from '../cargo/auth';
import { getCurrent, isWorkspaceSetUp } from '../cargo/current';

export const FIXTURE_SIGNED_IN_COOKIE = 'lurka-test-signed-in';

export const getViewer = cache(async (): Promise<Viewer> => {
  const current = await getCurrent();
  if (current.outcome === 'fixtures') {
    const cookieStore = await cookies();
    return cookieStore.get(FIXTURE_SIGNED_IN_COOKIE) !== undefined
      ? { outcome: 'ready', firstName: 'Sam', isFixtures: true }
      : { outcome: 'signedOut', isFixtures: true };
  }
  if (current.outcome === 'signedOut') return { outcome: 'signedOut', isFixtures: false };
  const user = await getCargoUser();
  const firstName = user !== undefined ? user.firstName : '';
  if ((await isWorkspaceSetUp()) === false) return { outcome: 'needsWorkspace', firstName };
  return { outcome: 'ready', firstName, isFixtures: false };
});
