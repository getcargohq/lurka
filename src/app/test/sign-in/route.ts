import { type NextRequest, NextResponse } from 'next/server';
import { getReturnPath } from '@/lib/routes';
import { FIXTURE_SIGNED_IN_COOKIE } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';

/** On test fixtures, "Sign in with Cargo" lands here: a cookie, then back to the page. Not found otherwise. */
export function GET(request: NextRequest) {
  if (isTestFixtures() === false) return new NextResponse(null, { status: 404 });
  const returnTo = getReturnPath(request.nextUrl.searchParams.get('returnTo'));
  const response = NextResponse.redirect(new URL(returnTo, request.url));
  response.cookies.set(FIXTURE_SIGNED_IN_COOKIE, '1', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax'
  });
  return response;
}
