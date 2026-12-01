import { SESSION_COOKIE } from '@cargo-ai/auth';
import { type NextRequest, NextResponse } from 'next/server';
import { getCargoAuth } from '@/server/cargo/auth';
import { getLocalSignInToken, handleLocalSignIn } from '@/server/cargo/localSignIn';
import { WORKSPACE_COOKIE } from '@/server/cargo/workspaceCookie';
import { isTestFixtures } from '@/server/fixturesMode';
import { REQUEST_PATH_HEADER } from '@/server/requestPath';

/**
 * Mounts Sign in with Cargo (/auth/client.json, /auth/login, /auth/callback,
 * /auth/logout) and keeps the session rolling. Signing out also forgets the
 * workspace picked. Who may see a page is the page's call: /app sends anyone
 * signed out to Cargo sign-in, back to the path this proxy passes on.
 *
 * An expiring access token is refreshed here, where the new cookie can be
 * written: Server Components cannot set cookies. The new cookie also goes on
 * this request, so the pages it renders read the fresh token.
 */
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_PATH_HEADER, `${request.nextUrl.pathname}${request.nextUrl.search}`);
  if (isTestFixtures() === false && getLocalSignInToken() !== undefined) {
    const localResponse = handleLocalSignIn(request);
    if (localResponse !== undefined) return localResponse;
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const auth = getCargoAuth();
  if (isTestFixtures() === true || auth === undefined) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const authResponse = await auth.handleRequest(request);
  if (authResponse !== undefined) {
    if (request.nextUrl.pathname !== '/auth/logout') return authResponse;
    // Appended next to the header that clears the session, rather than through
    // NextResponse's cookie helpers, which rebuild every Set-Cookie header.
    const headers = new Headers(authResponse.headers);
    headers.append('set-cookie', `${WORKSPACE_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
    return new Response(authResponse.body, { status: authResponse.status, headers });
  }

  const { sessionCookie } = await auth.refreshSession(request.headers.get('cookie'));
  if (sessionCookie === undefined)
    return NextResponse.next({ request: { headers: requestHeaders } });

  request.cookies.set(SESSION_COOKIE, sessionCookie.value);
  requestHeaders.set('cookie', request.cookies.toString());
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.append('set-cookie', sessionCookie.setCookie);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.svg).*)']
};
