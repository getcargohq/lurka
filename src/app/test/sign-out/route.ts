import { type NextRequest, NextResponse } from 'next/server';
import { FIXTURE_SIGNED_IN_COOKIE } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';

export function GET(request: NextRequest) {
  if (isTestFixtures() === false) return new NextResponse(null, { status: 404 });
  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.delete(FIXTURE_SIGNED_IN_COOKIE);
  return response;
}
