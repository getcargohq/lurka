import type { Metadata } from 'next';
import { formatCount } from '@/lib/format';
import { buildAppPostPath, buildResultPath, chooseSignInPath } from '@/lib/routes';
import { AutoRefresh } from '@/product/AutoRefresh';
import {
  NoBuyersState,
  NotReadState,
  PublicAnswer,
  QueuedState,
  StartRead
} from '@/product/PublicAnswer';
import { PublicFrame } from '@/product/PublicFrame';
import { ReadingView } from '@/product/ReadingView';
import { getPublicResult, pollPublicResult } from '@/server/data/publicResults';
import { getViewer } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';
import { getFrameAccount } from '@/server/frameAccount';
import { getShareURL } from '@/server/publicLinks';

export const maxDuration = 800;

type ResultRouteProps = {
  params: Promise<{ postId: string }>;
};

export async function generateMetadata({ params }: ResultRouteProps): Promise<Metadata> {
  const { postId } = await params;
  const result = await getPublicResult(postId);
  if (result.outcome !== 'done') return { title: 'Who could buy' };
  const { summary } = result;
  const title = `${formatCount(summary.counts.engaged)} engaged. ${formatCount(summary.breakdown.couldBuy)} could buy.`;
  const description = `@${summary.post.authorHandle}'s post on X: ${formatCount(summary.post.viewCount)} views, ${formatCount(summary.counts.engaged)} people engaged, ${formatCount(summary.breakdown.couldBuy)} could buy. Sorted by TypeSafe.`;
  return {
    title,
    description,
    openGraph: { title, description, url: getShareURL(postId), type: 'website' },
    twitter: { card: 'summary_large_image', title, description }
  };
}

export default async function ResultRoute({ params }: ResultRouteProps) {
  const { postId } = await params;
  const [result, account, viewer] = await Promise.all([
    pollPublicResult(postId),
    getFrameAccount(buildResultPath(postId)),
    getViewer()
  ]);
  const appPath = buildAppPostPath(postId);
  const unlockHref =
    viewer.outcome === 'signedOut' ? chooseSignInPath(isTestFixtures(), appPath) : appPath;
  const sortHref = `${buildResultPath(postId)}/sort`;
  const now = Date.now();

  if (result.outcome === 'done') {
    return (
      <PublicFrame
        account={account}
        footer="checkAgain"
        hasPhoneBar={result.summary.breakdown.couldBuy > 0}
      >
        {result.summary.breakdown.couldBuy > 0 ? (
          <PublicAnswer
            summary={result.summary}
            shareURL={getShareURL(postId)}
            unlockHref={unlockHref}
            sortHref={sortHref}
            now={now}
          />
        ) : (
          <NoBuyersState summary={result.summary} sortHref={sortHref} now={now} />
        )}
      </PublicFrame>
    );
  }
  if (result.outcome === 'failed') {
    return (
      <PublicFrame account={account} footer="checkAgain">
        <NotReadState postID={postId} message={result.message} />
      </PublicFrame>
    );
  }
  if (result.outcome === 'queued') {
    return (
      <PublicFrame account={account} footer="checkAgain">
        <AutoRefresh everyMilliseconds={1500} />
        <QueuedState
          postID={postId}
          place={result.place}
          isBudgetSpent={result.isBudgetSpent}
          unlockHref={unlockHref}
        />
      </PublicFrame>
    );
  }
  return (
    <PublicFrame account={account} footer="checkAgain">
      {result.outcome === 'notRead' ? <StartRead postID={postId} /> : null}
      <AutoRefresh everyMilliseconds={1500} />
      <ReadingView
        postID={postId}
        post={result.outcome === 'running' ? result.post : null}
        progress={result.outcome === 'running' ? result.progress : null}
      />
    </PublicFrame>
  );
}
