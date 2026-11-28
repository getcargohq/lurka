import type { Metadata } from 'next';
import { formatCount } from '@/lib/format';
import { buildOnboardingPath, buildResultPath, chooseSignInPath } from '@/lib/routes';
import { type BuyersAccess, PostPage } from '@/product/PostPage';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicResult } from '@/server/data/publicResults';
import { getViewer } from '@/server/data/viewer';
import { getCRMName, getWorkspaceResult } from '@/server/data/workspaceData';
import { readFrameAccount } from '@/server/frameAccount';
import { isDemo } from '@/server/mode';
import { buildShareURL } from '@/server/publicLinks';

export const maxDuration = 300;

type ResultRouteProps = { params: Promise<{ postId: string }> };

export async function generateMetadata({ params }: ResultRouteProps): Promise<Metadata> {
  const { postId } = await params;
  const result = await getPublicResult(postId);
  if (result.outcome !== 'done') return { title: 'Who could buy' };
  const { summary } = result;
  const title = `${formatCount(summary.buyerCount)} could buy, out of ${formatCount(summary.counts.people)} who engaged`;
  const description = `@${summary.post.authorHandle}'s post: ${formatCount(summary.post.viewCount)} views, ${formatCount(summary.counts.people)} people engaged, ${formatCount(summary.buyerCount)} could buy.`;
  return {
    title,
    description,
    openGraph: { title, description, url: buildShareURL(postId), type: 'website' },
    twitter: { card: 'summary_large_image', title, description }
  };
}

async function readAccess(postID: string): Promise<BuyersAccess> {
  const returnTo = buildResultPath(postID);
  const viewer = await getViewer();
  if (viewer.outcome === 'signedOut') {
    return { outcome: 'signedOut', signInHref: chooseSignInPath(isDemo(), returnTo) };
  }
  if (viewer.outcome === 'needsWorkspace') {
    return { outcome: 'needsWorkspace', onboardingHref: buildOnboardingPath(returnTo) };
  }
  const [result, crmName] = await Promise.all([getWorkspaceResult(postID), getCRMName()]);
  return { outcome: 'ready', result, crmName };
}

export default async function ResultRoute({ params }: ResultRouteProps) {
  const { postId } = await params;
  const [result, account] = await Promise.all([
    getPublicResult(postId),
    readFrameAccount(buildResultPath(postId))
  ]);
  const access =
    result.outcome === 'done'
      ? await readAccess(postId)
      : { outcome: 'signedOut' as const, signInHref: '' };
  return (
    <PublicFrame account={account}>
      <PostPage postID={postId} result={result} access={access} shareURL={buildShareURL(postId)} />
    </PublicFrame>
  );
}
