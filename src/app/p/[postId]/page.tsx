import type { Metadata } from 'next';
import { formatCount } from '@/lib/format';
import { buildAppPostPath, buildResultPath, chooseSignInPath } from '@/lib/routes';
import { AutoRefresh } from '@/product/AutoRefresh';
import { PostReading, StartRead } from '@/product/PostReading';
import { NoBuyersState, NotReadState, PublicAnswer } from '@/product/PublicAnswer';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicResult } from '@/server/data/publicResults';
import { getViewer } from '@/server/data/viewer';
import { getFrameAccount } from '@/server/frameAccount';
import { isDemo } from '@/server/mode';
import { getShareURL } from '@/server/publicLinks';

export const maxDuration = 300;

type ResultRouteProps = {
  params: Promise<{ postId: string }>;
  searchParams: Promise<{ reading?: string | string[] }>;
};

/** The demo replays its read from the time in `?reading=`, so the link stays shareable. */
function getDemoStartedAt(reading: string | string[] | undefined): number | null {
  if (isDemo() === false || reading === undefined || Array.isArray(reading) === true) return null;
  return /^\d{10,14}$/.test(reading) === true ? Number(reading) : null;
}

export async function generateMetadata({ params }: ResultRouteProps): Promise<Metadata> {
  const { postId } = await params;
  const result = await getPublicResult(postId, null);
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

export default async function ResultRoute({ params, searchParams }: ResultRouteProps) {
  const [{ postId }, { reading }] = await Promise.all([params, searchParams]);
  const demoStartedAt = getDemoStartedAt(reading);
  const [result, account, viewer] = await Promise.all([
    getPublicResult(postId, demoStartedAt),
    getFrameAccount(buildResultPath(postId)),
    getViewer()
  ]);
  const appPath = buildAppPostPath(postId);
  const unlockHref = viewer.outcome === 'signedOut' ? chooseSignInPath(isDemo(), appPath) : appPath;
  const sortHref = `${buildResultPath(postId)}/sort`;
  const now = Date.now();

  if (result.outcome === 'done') {
    return (
      <PublicFrame account={account} footer="note">
        {demoStartedAt !== null ? <AutoRefresh cleanPath={buildResultPath(postId)} /> : null}
        {result.summary.breakdown.couldBuy > 0 ? (
          <PublicAnswer
            summary={result.summary}
            shareURL={getShareURL(postId)}
            unlockHref={unlockHref}
            sortHref={sortHref}
            now={now}
          />
        ) : (
          <NoBuyersState summary={result.summary} sortHref={sortHref} />
        )}
      </PublicFrame>
    );
  }
  if (result.outcome === 'failed') {
    return (
      <PublicFrame account={account} footer="note">
        <NotReadState postID={postId} message={result.message} />
      </PublicFrame>
    );
  }
  return (
    <PublicFrame account={account} footer="note">
      {result.outcome === 'notRead' ? <StartRead postID={postId} /> : null}
      <AutoRefresh everyMilliseconds={demoStartedAt !== null ? 700 : 1500} />
      <PostReading
        post={result.outcome === 'running' ? result.post : null}
        progress={result.outcome === 'running' ? result.progress : null}
        now={now}
      />
    </PublicFrame>
  );
}
