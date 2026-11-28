import type { Metadata } from 'next';
import { formatCount } from '@/lib/format';
import { PublicFrame } from '@/product/PublicFrame';
import { ReadPrompt, ResultScreen } from '@/product/ResultScreen';
import { RunningNotice } from '@/product/RunningNotice';
import { getPublicResult } from '@/server/data/publicResults';
import { buildShareURL, readSignInHref } from '@/server/publicLinks';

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

export default async function ResultRoute({ params }: ResultRouteProps) {
  const { postId } = await params;
  const result = await getPublicResult(postId);
  const signInHref = readSignInHref(`/p/${postId}`);
  return (
    <PublicFrame signInHref={signInHref}>
      {result.outcome === 'done' ? (
        <ResultScreen
          summary={result.summary}
          signInHref={signInHref}
          shareURL={buildShareURL(postId)}
        />
      ) : null}
      {result.outcome === 'running' ? (
        <RunningNotice
          title="Reading everyone who engaged"
          description="Reposts, replies and quotes, each person judged on their profile and what they wrote. This takes a minute or two; the page fills in on its own."
        />
      ) : null}
      {result.outcome === 'notRead' ? (
        <ReadPrompt
          postID={postId}
          title="This post has not been read yet"
          description="Read everyone who reposted, replied or quoted it, and find out how many could buy."
          actionLabel="Find the buyers"
        />
      ) : null}
      {result.outcome === 'failed' ? (
        <ReadPrompt
          postID={postId}
          title="We could not read this post"
          description={result.message}
          actionLabel="Try again"
        />
      ) : null}
    </PublicFrame>
  );
}
