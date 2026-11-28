import 'server-only';
import { type Auth, buildAuth, type Session } from '@cargo-ai/auth';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import type { CargoUser } from '../../types';
import { getLocalSignInToken, hasLocalSession, localSessionCookie, localUser } from './localSignIn';
import { getAppURL, getCargoApiURL, getCargoAuthIssuer, getSessionSecret } from './settings';

/**
 * Sign in with Cargo: the app is known to Cargo by the metadata document it
 * serves at /auth/client.json, signs users in with PKCE and keeps their tokens
 * in an encrypted cookie. It holds no Cargo secret. The token reaches every
 * workspace the user belongs to; each call names its workspace.
 */

/**
 * Write on what the app changes: engager records, the model it deploys, the state and its
 * folder, and the runs it starts (X reads, Jev, email finding). Connections are read to find
 * the X connector. Read on the credits left.
 */
const scope = [
  'storage:write',
  'orchestration:write',
  'connection:read',
  'workspaceManagement:write',
  'billing:read'
];

const shared: { auth: Auth | undefined } = { auth: undefined };

export function getCargoAuth(): Auth | undefined {
  if (shared.auth !== undefined) return shared.auth;
  const sessionSecret = getSessionSecret();
  const appUrl = getAppURL();
  if (sessionSecret === undefined || appUrl === undefined) return undefined;
  shared.auth = buildAuth({
    appUrl,
    appName: 'Realreach',
    scope,
    sessionSecret,
    issuer: getCargoAuthIssuer(),
    apiUrl: getCargoApiURL()
  });
  return shared.auth;
}

type LiveSession = { accessToken: string; user: CargoUser };

function toCargoUser(session: Session): CargoUser {
  const { email, firstName, lastName } = session.user;
  const fullName = [firstName, lastName]
    .filter((part) => part !== null && part.length > 0)
    .join(' ');
  return {
    firstName: firstName !== null ? firstName : '',
    name: fullName.length > 0 ? fullName : email,
    email
  };
}

/**
 * The session in this request's cookies, once per request. The proxy refreshes
 * its access token before pages run; one that still expired (Cargo was
 * unreachable then) counts as signed out rather than failing every call.
 * Local sign-in, when on, stands in for Sign in with Cargo.
 */
const getLiveSession = cache(async (): Promise<LiveSession | undefined> => {
  const requestHeaders = await headers();
  const localToken = getLocalSignInToken();
  if (localToken !== undefined) {
    const cookie = (await cookies()).get(localSessionCookie);
    const isSignedIn = hasLocalSession(
      cookie !== undefined ? cookie.value : undefined,
      `http://${requestHeaders.get('host')}`
    );
    return isSignedIn === true ? { accessToken: localToken, user: localUser } : undefined;
  }
  const auth = getCargoAuth();
  if (auth === undefined) return undefined;
  const session = await auth.getSession(requestHeaders.get('cookie'));
  if (session === undefined || session.expiresAt <= Date.now() / 1000) return undefined;
  return { accessToken: session.accessToken, user: toCargoUser(session) };
});

/** The user's Cargo access token, or undefined when signed out. */
export async function getCargoAccessToken(): Promise<string | undefined> {
  const session = await getLiveSession();
  return session !== undefined ? session.accessToken : undefined;
}

/** The signed-in user, or undefined when signed out. */
export async function getCargoUser(): Promise<CargoUser | undefined> {
  const session = await getLiveSession();
  return session !== undefined ? session.user : undefined;
}
