import { NextResponse } from 'next/server';
import { parseResultParams } from '@/lib/postURL';
import { getPublicResult } from '@/server/data/publicResults';

/**
 * Whether the public answer for a post is finished, for `lurka check` to print its link. It
 * only reads: unlike the page, it never moves the line or starts a read.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/p/[network]/[postId]/answer.json'>
) {
  const { network, postId: id } = await params;
  const postId = parseResultParams(network, id);
  if (postId === null) return new NextResponse(null, { status: 404 });
  const result = await getPublicResult(postId);
  return NextResponse.json(
    { isAnswered: result.outcome === 'done' },
    { headers: { 'cache-control': 'no-store' } }
  );
}
