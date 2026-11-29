import { type NextRequest, NextResponse } from 'next/server';
import { buildAppPostPath, chooseSignInPath } from '@/lib/routes';
import { zodSellsToInput } from '@/lib/validators';
import { getViewer } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';

/**
 * Sorting a post again for someone else's buyers: it runs in the user's own workspace, so it
 * goes through sign-in when needed, then to the post in the app with the new line.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/p/[postId]/sort'>) {
  const { postId } = await params;
  const parsed = zodSellsToInput.safeParse(request.nextUrl.searchParams.get('sellsTo'));
  const appPath = buildAppPostPath(postId);
  const target =
    parsed.success === true && parsed.data !== ''
      ? `${appPath}?sellsTo=${encodeURIComponent(parsed.data)}`
      : appPath;
  const viewer = await getViewer();
  const destination =
    viewer.outcome === 'signedOut' ? chooseSignInPath(isTestFixtures(), target) : target;
  return NextResponse.redirect(new URL(destination, request.url));
}
