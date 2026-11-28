import { formatCount } from '@/lib/format';
import { PostQuote } from '@/product/PostQuote';
import { RoleBars } from '@/product/RoleBars';
import { RunningNotice } from '@/product/RunningNotice';
import type { PublicResult } from '@/types';
import { type BuyersAccess, BuyersPanel } from './BuyersPanel';
import { ReadPrompt } from './ReadPrompt';
import { SellsToLine } from './SellsToLine';
import { ShareCard } from './ShareCard';

type PostPageProps = {
  postID: string;
  result: PublicResult;
  access: BuyersAccess;
  shareURL: string;
};

/**
 * `/p/[postId]`, the whole flow on one page: live progress while the post is read, then the
 * answer, who engaged, the list (locked, or unlocked once signed in), and the share card.
 */
export const PostPage = ({ postID, result, access, shareURL }: PostPageProps) => {
  if (result.outcome === 'running') {
    return <RunningNotice title="Reading everyone who engaged" progress={result.progress} />;
  }
  if (result.outcome === 'notRead') {
    return (
      <ReadPrompt
        postID={postID}
        title="This post has not been read yet"
        description="Read everyone who reposted, replied or quoted it, and find out how many could buy."
        actionLabel="Find the buyers"
      />
    );
  }
  if (result.outcome === 'failed') {
    return (
      <ReadPrompt
        postID={postID}
        title="We could not read this post"
        description={result.message}
        actionLabel="Try again"
      />
    );
  }
  const { summary } = result;
  const { post, counts } = summary;
  return (
    <>
      <PostQuote post={post} />
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
          {formatCount(post.viewCount)} views. {formatCount(counts.people)} people engaged.{' '}
          <span className="font-bold">{formatCount(summary.buyerCount)} could buy.</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Read {formatCount(counts.reposts)} reposts, {formatCount(counts.replies)} replies and{' '}
          {formatCount(counts.quotes)} quotes. Likes are private on X.
          {summary.setAsideCount > 0
            ? ` ${formatCount(summary.setAsideCount)} launch promoters set aside.`
            : ''}
        </p>
        <SellsToLine
          postID={postID}
          sellsTo={summary.sellsTo}
          signInHref={access.outcome === 'signedOut' ? access.signInHref : null}
        />
      </section>
      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
        <h2 className="text-sm font-semibold">Who engaged</h2>
        <RoleBars roles={summary.roles} />
      </section>
      <BuyersPanel postID={postID} buyerCount={summary.buyerCount} access={access} />
      <ShareCard
        shareURL={shareURL}
        shareText={`${formatCount(post.viewCount)} views, ${formatCount(counts.people)} people engaged, ${formatCount(summary.buyerCount)} could buy.`}
      />
    </>
  );
};
