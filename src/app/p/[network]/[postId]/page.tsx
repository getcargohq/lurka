import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_CONFIG } from '@/lib/lurkaConfig';
import { parseResultParams } from '@/lib/postURL';
import { buildResultMetadata } from '@/lib/resultMetadata';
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
import { getAuthorLink, getPublicResult, pollPublicResult } from '@/server/data/publicResults';
import { getViewer } from '@/server/data/viewer';
import { isTestFixtures } from '@/server/fixturesMode';
import { getFrameAccount } from '@/server/frameAccount';
import { getShareURL } from '@/server/publicLinks';

export const maxDuration = 800;

type ResultRouteProps = {
  params: Promise<{ network: string; postId: string }>;
};

export async function generateMetadata({ params }: ResultRouteProps): Promise<Metadata> {
  const { network, postId: id } = await params;
  const postId = parseResultParams(network, id);
  if (postId === null) notFound();
  return buildResultMetadata(await getPublicResult(postId), getShareURL(postId));
}

export default async function ResultRoute({ params }: ResultRouteProps) {
  const { network, postId: id } = await params;
  const postId = parseResultParams(network, id);
  if (postId === null) notFound();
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
    const authorLink = await getAuthorLink(result.summary.post.authorHandle);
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
            authorLink={authorLink}
            now={now}
          />
        ) : (
          <NoBuyersState
            summary={result.summary}
            sortHref={sortHref}
            authorLink={authorLink}
            now={now}
          />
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
        <AutoRefresh everyMilliseconds={PUBLIC_CONFIG.queuedRefreshMilliseconds} />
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
      <AutoRefresh everyMilliseconds={PUBLIC_CONFIG.readingRefreshMilliseconds} />
      <ReadingView
        postID={postId}
        post={result.outcome === 'running' ? result.post : null}
        progress={result.outcome === 'running' ? result.progress : null}
      />
    </PublicFrame>
  );
}
