import 'server-only';
import { type Auth, buildAuth, type Session } from '@cargo-ai/auth';
import { headers } from 'next/headers';
import { cache } from 'react';
import type { CargoUser } from '../../types';
import { readAppURL, readCargoApiURL, readCargoAuthIssuer, readSessionSecret } from './settings';

/**
 * Sign in with Cargo: the app is known to Cargo by the metadata document it
 * serves at /auth/client.json, signs users in with PKCE and keeps their tokens
 * in an encrypted cookie. It holds no Cargo secret. The token reaches every
 * workspace the user belongs to; each call names its workspace.
 */

/**
 * Write on what the app changes: signal and state records, the models and
 * tools it deploys, the state and its folder, delivery actions, the
 * person's daily email. Connections are write too, because Cargo serves a
 * connector's lists (the CRM's owners, Cargo Signals' tools) on write. Read
 * on the credits left.
 */
const scope = [
  'storage:write',
  'orchestration:write',
  'connection:write',
  'workspaceManagement:write',
  'notification:write',
  'billing:read'
];

let cargoAuth: Auth | undefined;

export function getCargoAuth(): Auth | undefined {
  if (cargoAuth !== undefined) return cargoAuth;
  const sessionSecret = readSessionSecret();
  const appUrl = readAppURL();
  if (sessionSecret === undefined || appUrl === undefined) return undefined;
  cargoAuth = buildAuth({
    appUrl,
    appName: 'Tiltly',
    scope,
    sessionSecret,
    issuer: readCargoAuthIssuer(),
    apiUrl: readCargoApiURL()
  });
  return cargoAuth;
}

/**
 * The session in this request's cookies, once per request. The proxy refreshes
 * its access token before pages run; one that still expired (Cargo was
 * unreachable then) counts as signed out rather than failing every call.
 */
const getLiveSession = cache(async (): Promise<Session | undefined> => {
  const auth = getCargoAuth();
  if (auth === undefined) return undefined;
  const requestHeaders = await headers();
  const session = await auth.getSession(requestHeaders.get('cookie'));
  if (session === undefined || session.expiresAt <= Date.now() / 1000) return undefined;
  return session;
});

/** The user's Cargo access token, or undefined when signed out. */
export async function getCargoAccessToken(): Promise<string | undefined> {
  const session = await getLiveSession();
  return session !== undefined ? session.accessToken : undefined;
}

/** The signed-in user, or undefined when signed out. */
export async function getCargoUser(): Promise<CargoUser | undefined> {
  const session = await getLiveSession();
  if (session === undefined) return undefined;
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
