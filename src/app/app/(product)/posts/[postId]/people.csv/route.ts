import { getPostPeople } from '@/lib/board';
import { buildPeopleCSV } from '@/lib/csv';
import { AccessRefusedError } from '@/server/cargo/errors';
import { getBoard } from '@/server/data/workspaceData';

/** The post's people who could buy, as a spreadsheet: signed in only. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/app/posts/[postId]/people.csv'>
) {
  const { postId } = await params;
  try {
    const people = getPostPeople(await getBoard(), postId);
    return new Response(buildPeopleCSV(people, postId), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="realreach-${postId}.csv"`
      }
    });
  } catch (error) {
    if (error instanceof AccessRefusedError) return new Response('Sign in first.', { status: 401 });
    throw error;
  }
}
