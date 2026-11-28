import { createHmac } from 'node:crypto';
import { type NextRequest, NextResponse } from 'next/server';
import { getReturnPath, homePath } from '../../lib/routes';
import type { CargoUser } from '../../types';
import { getAppURL, getHostedToken, getSessionSecret } from './settings';
import { workspaceCookie } from './workspaceCookie';

/**
 * Sign in with Cargo cannot run on localhost: Cargo downloads the app's client metadata from
 * APP_BASE_URL and accepts only an HTTPS client id. For development, `LURKA_LOCAL_SIGN_IN=true`
 * signs in as the workspace of `CARGO_API_TOKEN` instead, so everything after sign-in runs
 * against real Cargo. It stays off in production builds and off any host but this machine.
 */

export const localSessionCookie = 'lurka-local-session';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export const localUser: CargoUser = { firstName: 'Local', name: 'Local sign-in', email: '' };

function isLocalHost(url: string): boolean {
  return URL.canParse(url) === true && localHosts.has(new URL(url).hostname) === true;
}

/** The token local sign-in acts with, or undefined when it is off. */
export function getLocalSignInToken(): string | undefined {
  if (process.env.LURKA_LOCAL_SIGN_IN !== 'true') return undefined;
  if (process.env.NODE_ENV === 'production') return undefined;
  const appURL = getAppURL();
  if (appURL === undefined || isLocalHost(appURL) === false) return undefined;
  if (getSessionSecret() === undefined) return undefined;
  return getHostedToken();
}

/**
 * The cookie's value: a keyed hash of AUTH_SESSION_SECRET, so a client that only sets Host to
 * localhost (anyone on the network, since `next dev` listens on every interface) cannot forge
 * a session. It survives restarts, unlike a value made when the server starts.
 */
function getLocalSessionValue(): string {
  const secret = getSessionSecret();
  return createHmac('sha256', secret !== undefined ? secret : '')
    .update('lurka-local-sign-in')
    .digest('hex');
}

/** Whether this request carries a local session, on a request made to this machine. */
export function hasLocalSession(cookieValue: string | undefined, headers: Headers): boolean {
  const host = headers.get('host');
  return (
    getLocalSignInToken() !== undefined &&
    cookieValue === getLocalSessionValue() &&
    host !== null &&
    isLocalRequest(`http://${host}`, headers) === true
  );
}

const cookieAttributes = 'Path=/; HttpOnly; SameSite=Lax';

/**
 * Whether the request was made to this machine: Next.js builds the request URL from the
 * server's own address, so the Host and X-Forwarded-Host a tunnel would send are checked too.
 */
export function isLocalRequest(requestURL: string, headers: Headers): boolean {
  const hosts = [headers.get('host'), headers.get('x-forwarded-host')].filter(
    (host): host is string => host !== null
  );
  return (
    isLocalHost(requestURL) === true &&
    hosts.every((host) => isLocalHost(`http://${host}`) === true)
  );
}

/**
 * Answers /auth/login and /auth/logout with a plain cookie, and the two routes only Cargo calls
 * with 404. Returns undefined for every other path, or when the request is not to this machine.
 */
export function handleLocalSignIn(request: NextRequest): Response | undefined {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith('/auth/') === true &&
    isLocalRequest(request.url, request.headers) === false
  ) {
    return new Response(null, { status: 404 });
  }
  if (isLocalHost(request.url) === false) return undefined;
  const { searchParams } = request.nextUrl;
  if (pathname === '/auth/login') {
    const response = NextResponse.redirect(
      new URL(getReturnPath(searchParams.get('returnTo')), request.url)
    );
    response.headers.append(
      'set-cookie',
      `${localSessionCookie}=${getLocalSessionValue()}; ${cookieAttributes}`
    );
    return response;
  }
  if (pathname === '/auth/logout') {
    const response = NextResponse.redirect(new URL(homePath, request.url));
    response.headers.append('set-cookie', `${localSessionCookie}=; ${cookieAttributes}; Max-Age=0`);
    response.headers.append('set-cookie', `${workspaceCookie}=; ${cookieAttributes}; Max-Age=0`);
    return response;
  }
  if (pathname === '/auth/client.json' || pathname === '/auth/callback') {
    return new Response(null, { status: 404 });
  }
  return undefined;
}
