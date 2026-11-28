import { type NextRequest, NextResponse } from 'next/server';
import { demoSignedInCookie } from '@/server/data/viewer';

export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.delete(demoSignedInCookie);
  return response;
}
