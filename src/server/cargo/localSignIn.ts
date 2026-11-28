import { type NextRequest, NextResponse } from 'next/server';
import { getReturnPath, homePath } from '../../lib/routes';
import type { CargoUser } from '../../types';
import { getAppURL, getHostedToken } from './settings';
import { workspaceCookie } from './workspaceCookie';

/**
 * Sign in with Cargo cannot run on localhost: Cargo downloads the app's client metadata from
 * APP_BASE_URL and accepts only an HTTPS client id. For development, `REALREACH_LOCAL_SIGN_IN=true`
 * signs in as the workspace of `CARGO_API_TOKEN` instead, so everything after sign-in runs
 * against real Cargo. It stays off in production builds and off any host but this machine.
 */

export const localSessionCookie = 'realreach-local-session';

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export const localUser: CargoUser = { firstName: 'Local', name: 'Local sign-in', email: '' };

function isLocalHost(url: string): boolean {
  return URL.canParse(url) === true && localHosts.has(new URL(url).hostname) === true;
}

/** The token local sign-in acts with, or undefined when it is off. */
export function getLocalSignInToken(): string | undefined {
  if (process.env.REALREACH_LOCAL_SIGN_IN !== 'true') return undefined;
  if (process.env.NODE_ENV === 'production') return undefined;
  const appURL = getAppURL();
  if (appURL === undefined || isLocalHost(appURL) === false) return undefined;
  return getHostedToken();
}

/** Whether this request carries a local session, on a request made to this machine. */
export function hasLocalSession(cookieValue: string | undefined, requestURL: string): boolean {
  return (
    getLocalSignInToken() !== undefined && cookieValue === '1' && isLocalHost(requestURL) === true
  );
}

const cookieAttributes = 'Path=/; HttpOnly; SameSite=Lax';

/**
 * Answers /auth/login and /auth/logout with a plain cookie, and the two routes only Cargo calls
 * with 404. Returns undefined for every other path, or when the request is not to this machine.
 */
export function handleLocalSignIn(request: NextRequest): Response | undefined {
  if (isLocalHost(request.url) === false) return undefined;
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/auth/login') {
    const response = NextResponse.redirect(
      new URL(getReturnPath(searchParams.get('returnTo')), request.url)
    );
    response.headers.append('set-cookie', `${localSessionCookie}=1; ${cookieAttributes}`);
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
