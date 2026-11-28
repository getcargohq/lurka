import { type NextRequest, NextResponse } from 'next/server';
import { buildAppPostPath, chooseSignInPath } from '@/lib/routes';
import { sellsToBody } from '@/lib/validators';
import { getViewer } from '@/server/data/viewer';
import { isDemo } from '@/server/mode';

/**
 * Sorting a post again for someone else's buyers: it runs in the user's own workspace, so it
 * goes through sign-in when needed, then to the post in the app with the new line.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/p/[postId]/sort'>) {
  const { postId } = await params;
  const parsed = sellsToBody.safeParse(request.nextUrl.searchParams.get('sellsTo'));
  const appPath = buildAppPostPath(postId);
  const target =
    parsed.success === true && parsed.data !== ''
      ? `${appPath}?sellsTo=${encodeURIComponent(parsed.data)}`
      : appPath;
  const viewer = await getViewer();
  const destination = viewer.outcome === 'signedOut' ? chooseSignInPath(isDemo(), target) : target;
  return NextResponse.redirect(new URL(destination, request.url));
}
