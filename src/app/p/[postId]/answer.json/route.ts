import { NextResponse } from 'next/server';
import { getPublicResult } from '@/server/data/publicResults';

/**
 * Whether the public answer for a post is finished, for `lurka check` to print its link. It
 * only reads: unlike the page, it never moves the line or starts a read.
 */
export async function GET(_request: Request, { params }: RouteContext<'/p/[postId]/answer.json'>) {
  const { postId } = await params;
  const result = await getPublicResult(postId);
  return NextResponse.json(
    { isAnswered: result.outcome === 'done' },
    { headers: { 'cache-control': 'no-store' } }
  );
}
