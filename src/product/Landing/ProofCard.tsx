import { ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';
import { describeReadAge, formatCompact, formatCount, summarizePostText } from '@/lib/format';
import { buildResultPath } from '@/lib/routes';
import { BlurredBuyerRow } from '@/product/BlurredBuyerRow';
import { Crowd } from '@/product/Crowd';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { PostSummary } from '@/types';

/** A real public answer: the views, the number who could buy, the crowd, and blurred rows. */
export const ProofCard = ({ summary, now }: { summary: PostSummary; now: number }) => {
  const { post, breakdown, counts } = summary;
  return (
    <Link
      href={buildResultPath(post.postID)}
      className="group dark flex min-w-0 flex-col gap-5 rounded-3xl bg-background p-5 text-foreground shadow-lg ring-1 ring-edge focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground md:p-7 dark:bg-card"
      aria-label={`@${post.authorHandle}'s post: ${formatCount(breakdown.couldBuy)} of ${formatCount(counts.engaged)} people could buy. See the answer`}
    >
      <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="md"
          isInk
        />
        <span className="flex min-w-0 flex-col leading-tight">
          <b className="truncate text-sm font-semibold text-foreground">@{post.authorHandle}</b>
          <span className="truncate">{summarizePostText(post.text, 56)}</span>
        </span>
      </div>
      <div className="flex items-end justify-between gap-4">
        <span className="flex flex-col">
          <span className="text-7xl leading-none font-semibold tracking-tighter text-buyer tabular-nums md:text-8xl">
            {formatCount(breakdown.couldBuy)}
          </span>
          <span className="mt-2 text-base font-medium">could buy</span>
        </span>
        <span className="flex flex-col items-end gap-1 pb-1 text-right text-sm text-muted-foreground">
          <span>
            <b className="font-semibold text-foreground tabular-nums">
              {formatCompact(post.viewCount)}
            </b>{' '}
            views
          </span>
          <span>
            <b className="font-semibold text-foreground tabular-nums">
              {formatCount(counts.engaged)}
            </b>{' '}
            engaged
          </span>
        </span>
      </div>
      <Crowd breakdown={breakdown} columns={20} />
      <ul className="hidden flex-col gap-1.5 md:flex">
        {summary.previews.slice(0, 2).map((preview, index) => (
          <BlurredBuyerRow key={preview.said} preview={preview} index={index} isOnDark />
        ))}
      </ul>
      <span className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{describeReadAge(summary.judgedAt, now)} on Lurka</span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          See the answer
          <ArrowRightIcon
            className="size-3.5 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
};
