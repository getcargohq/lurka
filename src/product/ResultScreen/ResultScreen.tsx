import { formatCount } from '@/lib/format';
import { PostQuote } from '@/product/PostQuote';
import { RoleBars } from '@/product/RoleBars';
import type { PostSummary } from '@/types';
import { LockedBuyers } from './LockedBuyers';
import { ShareCard } from './ShareCard';

type ResultScreenProps = {
  summary: PostSummary;
  signInHref: string;
  shareURL: string;
};

/** A post's public result: the post, the answer, who engaged, and the way to the names. */
export const ResultScreen = ({ summary, signInHref, shareURL }: ResultScreenProps) => {
  const { post, counts } = summary;
  return (
    <>
      <PostQuote post={post} />
      <section className="flex flex-col gap-2">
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
      </section>
      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
        <h2 className="text-sm font-semibold">Who engaged</h2>
        <RoleBars roles={summary.roles} />
      </section>
      <LockedBuyers buyerCount={summary.buyerCount} signInHref={signInHref} />
      <ShareCard
        shareURL={shareURL}
        shareText={`${formatCount(post.viewCount)} views, ${formatCount(counts.people)} people engaged, ${formatCount(summary.buyerCount)} could buy.`}
      />
    </>
  );
};
