import type { Metadata } from 'next';
import { getPostPeople } from '@/lib/board';
import { AutoRefresh } from '@/product/AutoRefresh';
import { PostPending, PostScreen, RefreshFailure, UnlockPost } from '@/product/PostScreen';
import { getBoard, getNow, getShellAccount, getWorkspaceResult } from '@/server/data/workspaceData';
import { requireReadyViewer } from '@/server/guard';

export const metadata: Metadata = { title: 'Post' };

// Unlocking a post may read it after the response: up to a few minutes.
export const maxDuration = 800;

type PostRouteProps = {
  params: Promise<{ postId: string }>;
  searchParams: Promise<{ sellsTo?: string | string[] }>;
};

export default async function PostRoute({ params, searchParams }: PostRouteProps) {
  await requireReadyViewer();
  const [{ postId }, { sellsTo }] = await Promise.all([params, searchParams]);
  const wanted = sellsTo !== undefined && Array.isArray(sellsTo) === false ? sellsTo : '';
  const [result, board, now, account] = await Promise.all([
    getWorkspaceResult(postId),
    getBoard(),
    getNow(),
    getShellAccount()
  ]);

  if (result.outcome === 'done') {
    const people = getPostPeople(board, postId);
    const isFindingEmails = people.some((person) => person.emailStatus === 'pending');
    return (
      <>
        {wanted !== '' && wanted !== result.analysis.sellsTo ? (
          <UnlockPost postID={postId} sellsTo={wanted} />
        ) : null}
        {isFindingEmails === true ? <AutoRefresh everyMilliseconds={5000} /> : null}
        <PostScreen
          summary={{
            post: result.analysis.post,
            counts: result.analysis.counts,
            breakdown: result.analysis.breakdown,
            previews: result.analysis.previews,
            sellsTo: result.analysis.sellsTo,
            judgedAt: result.analysis.judgedAt
          }}
          people={people}
          now={now}
          notice={
            result.refreshFailure !== null ? (
              <RefreshFailure
                reason={result.refreshFailure.reason}
                message={result.refreshFailure.message}
                buyURL={account.credits !== null ? account.credits.buyURL : null}
              />
            ) : undefined
          }
        />
      </>
    );
  }
  return (
    <>
      {result.outcome === 'notRead' ? <UnlockPost postID={postId} sellsTo={wanted} /> : null}
      {result.outcome !== 'failed' ? <AutoRefresh everyMilliseconds={2000} /> : null}
      <PostPending
        postID={postId}
        post={result.outcome === 'running' ? result.post : null}
        progress={result.outcome === 'running' ? result.progress : null}
        failure={result.outcome === 'failed' ? result.message : null}
        isOutOfCredits={result.outcome === 'failed' && result.reason === 'noCredits'}
        buyURL={account.credits !== null ? account.credits.buyURL : null}
      />
    </>
  );
}
