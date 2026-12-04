import 'server-only';
import {
  type Auth,
  type AuthConfig,
  buildAuth,
  MIN_REDIRECT_PROXY_SECRET_LENGTH,
  type Session
} from '@cargo-ai/auth';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import type { CargoUser, LiveSession } from '../../types';
import {
  getLocalSignInToken,
  hasLocalSession,
  LOCAL_SESSION_COOKIE,
  LOCAL_USER
} from './localSignIn';
import {
  getAppURL,
  getCargoApiURL,
  getCargoAuthIssuer,
  getRedirectProxySecret,
  getSessionSecret,
  getSignInURL
} from './settings';

/**
 * Sign in with Cargo: the app is known to Cargo by the metadata document it
 * serves at /auth/client.json, signs users in with PKCE and keeps their tokens
 * in an encrypted cookie. It holds no Cargo secret. The token reaches every
 * workspace the user belongs to; each call names its workspace.
 */

/**
 * Write on what the app changes: engager records, the model it deploys, the state and its
 * folder, and the runs it starts (X reads, Jev, email finding). Connections are read to find
 * the X connector. Write on billing, so Buy credits can mint Cargo's buy page a short-lived
 * token (Cargo's OAuth scopes are per domain; the token itself holds only buying credits and
 * saving a card).
 */
const SCOPE = [
  'storage:write',
  'orchestration:write',
  'connection:read',
  'workspaceManagement:write',
  'billing:write'
];

const SHARED: { auth: Auth | undefined } = { auth: undefined };

export function getCargoAuth(): Auth | undefined {
  if (SHARED.auth !== undefined) return SHARED.auth;
  const sessionSecret = getSessionSecret();
  const appUrl = getAppURL();
  const signInUrl = getSignInURL();
  if (sessionSecret === undefined || appUrl === undefined || signInUrl === undefined) {
    return undefined;
  }
  SHARED.auth = buildAuth({
    appUrl: signInUrl,
    appName: 'Lurka',
    scope: SCOPE,
    sessionSecret,
    issuer: getCargoAuthIssuer(),
    apiUrl: getCargoApiURL(),
    // Previews sit behind Vercel's login, where Cargo cannot read their client.json: they sign
    // in through production, which sends each sign-in back to the preview that started it.
    redirectProxy: getRedirectProxy(appUrl)
  });
  return SHARED.auth;
}

/**
 * The redirect proxy previews sign in through: production's address and the shared secret.
 * `buildAuth` throws on a secret too short to keep anyone out, and sign-in is built on every
 * request, so such a secret leaves the proxy off instead: only previews fail to sign in.
 */
function getRedirectProxy(appUrl: string): AuthConfig['redirectProxy'] {
  const secret = getRedirectProxySecret();
  if (secret === undefined) return undefined;
  if (secret.length < MIN_REDIRECT_PROXY_SECRET_LENGTH) {
    console.error(
      `AUTH_REDIRECT_PROXY_SECRET is under ${MIN_REDIRECT_PROXY_SECRET_LENGTH} characters: previews cannot sign in until it is fixed.`
    );
    return undefined;
  }
  return { url: appUrl, secret };
}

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
    const cookie = (await cookies()).get(LOCAL_SESSION_COOKIE);
    const isSignedIn = hasLocalSession(
      cookie !== undefined ? cookie.value : undefined,
      requestHeaders
    );
    return isSignedIn === true ? { accessToken: localToken, user: LOCAL_USER } : undefined;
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
