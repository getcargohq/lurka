import { type NextRequest, NextResponse } from 'next/server';
import { parseResultParams } from '@/lib/postURL';
import { buildAppPostPath, chooseSignInPath } from '@/lib/routes';
import { zodSellsToInput } from '@/lib/validators';
import { getViewer } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';

/**
 * Sorting a post again for someone else's buyers: it runs in the user's own workspace, so it
 * goes through sign-in when needed, then to the post in the app with the new line.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/p/[network]/[postId]/sort'>
) {
  const { network, postId: id } = await params;
  const postId = parseResultParams(network, id);
  if (postId === null) return new NextResponse(null, { status: 404 });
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
