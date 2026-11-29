import { ArrowRightIcon, Share2Icon } from 'lucide-react';
import Link from 'next/link';
import { formatCount } from '@/lib/format';
import { buildResultPath } from '@/lib/routes';
import type { PostSummary } from '@/types';
import { SectionTag } from './SectionTag';

/**
 * What people post: the answer's own card for X, so the reward is visible before anyone pastes
 * a link. It is the real card of the post shown as proof above.
 */
export const ShareCardSection = ({ summary }: { summary: PostSummary }) => (
  <section aria-labelledby="share-heading" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
    <div className="grid items-center gap-8 rounded-3xl border bg-card p-6 md:grid-cols-5 md:gap-12 md:p-10">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-2">
        <SectionTag icon={Share2Icon}>Share</SectionTag>
        <h2
          id="share-heading"
          className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          Post your number
        </h2>
        <p className="max-w-md text-pretty text-secondary-foreground">
          Every answer comes with a card made for X: how many could buy, out of everyone who
          engaged. People see it in their feed and check their own post.
        </p>
        <Link
          href={buildResultPath(summary.post.postID)}
          className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
        >
          See this answer
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      {/* biome-ignore lint/performance/noImgElement: a generated share card, already sized for X */}
      <img
        src={`${buildResultPath(summary.post.postID)}/opengraph-image`}
        alt={`The share card: ${formatCount(summary.breakdown.couldBuy)} could buy, of ${formatCount(summary.counts.engaged)} who engaged with @${summary.post.authorHandle}'s post.`}
        width={1200}
        height={630}
        loading="lazy"
        className="h-auto w-full min-w-0 rounded-2xl border md:col-span-3"
      />
    </div>
  </section>
);
