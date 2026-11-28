import { buildPeopleCSV } from '@/lib/csv';
import { AccessRefusedError } from '@/server/cargo/errors';
import { getBoard } from '@/server/data/workspaceData';

/** Everyone who could buy, across every post checked, as a spreadsheet: signed in only. */
export async function GET() {
  try {
    const board = await getBoard();
    return new Response(buildPeopleCSV(board.people, null), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="realreach-people.csv"'
      }
    });
  } catch (error) {
    if (error instanceof AccessRefusedError) return new Response('Sign in first.', { status: 401 });
    throw error;
  }
}
