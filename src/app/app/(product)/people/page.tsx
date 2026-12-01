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
    post?: string | string[];
  }>;
};

export default async function PeopleRoute({ searchParams }: PeopleRouteProps) {
  await requireReadyViewer();
  const [params, board, posts, now] = await Promise.all([
    searchParams,
    getBoard(),
    getReadPosts(),
    getNow()
  ]);
  const handle = getParam(params.person);
  const postID = getParam(params.post);
  return (
    <PeopleScreen
      board={board}
      posts={posts}
      initialPostID={posts.some((entry) => entry.post.postID === postID) === true ? postID : null}
      initialView={parsePeopleView(getParam(params.view))}
      initialQuery={getParam(params.q)}
      initialHandle={handle !== '' ? handle : null}
      now={now}
    />
  );
}

function getParam(value: string | string[] | undefined): string {
  return value !== undefined && Array.isArray(value) === false ? value : '';
}
