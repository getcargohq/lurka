import type { Metadata } from 'next';
import { parsePeopleView } from '@/lib/routes';
import { PeopleScreen } from '@/product/PeopleScreen';
import { getBoard, getNow, getReadPosts } from '@/server/data/workspaceData';
import { requireReadyViewer } from '@/server/guard';

export const metadata: Metadata = { title: 'People' };

type PeopleRouteProps = {
  searchParams: Promise<{
    view?: string | string[];
    q?: string | string[];
    person?: string | string[];
  }>;
};

function getParam(value: string | string[] | undefined): string {
  return value !== undefined && Array.isArray(value) === false ? value : '';
}

export default async function PeopleRoute({ searchParams }: PeopleRouteProps) {
  await requireReadyViewer();
  const [params, board, posts, now] = await Promise.all([
    searchParams,
    getBoard(),
    getReadPosts(),
    getNow()
  ]);
  const handle = getParam(params.person);
  return (
    <PeopleScreen
      board={board}
      postCount={posts.length}
      initialView={parsePeopleView(getParam(params.view))}
      initialQuery={getParam(params.q)}
      initialHandle={handle !== '' ? handle : null}
      now={now}
    />
  );
}
