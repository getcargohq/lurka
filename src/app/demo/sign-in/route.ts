import { type NextRequest, NextResponse } from 'next/server';
import { readReturnPath } from '@/lib/routes';
import { demoSignedInCookie } from '@/server/data/viewer';
import { isDemo } from '@/server/mode';

/** On demo data, "Sign in with Cargo" lands here: a cookie, then back to the page. */
export function GET(request: NextRequest) {
  const returnTo = readReturnPath(request.nextUrl.searchParams.get('returnTo'));
  const response = NextResponse.redirect(new URL(returnTo, request.url));
  if (isDemo() === true) {
    response.cookies.set(demoSignedInCookie, '1', { path: '/', httpOnly: true, sameSite: 'lax' });
  }
  return response;
}
