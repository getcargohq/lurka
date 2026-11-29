import { formatCount } from '@/lib/format';
import { describeSampleBrief, describeSellsTo } from '@/lib/summary';
import { SortedByTypeSafe } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import { PostCard } from '@/product/PostCard';
import { ShareActions } from '@/product/ShareActions';
import type { PostSummary } from '@/types';
import { SellsToChange } from './SellsToChange';
import { SignInNote } from './SignInNote';
import { UnlockButton } from './UnlockButton';

type AnswerSummaryProps = {
  summary: PostSummary;
  shareURL: string;
  shareText: string;
  unlockHref: string;
  sortHref: string;
  now: number;
};

/**
 * The answer's column: the post, then one statement (how many could buy, of how many engaged),
 * one quiet line on how it was sorted, and the next step. On a phone the next step is the pinned
 * bar instead.
 */
export const AnswerSummary = ({
  summary,
  shareURL,
  shareText,
  unlockHref,
  sortHref,
  now
}: AnswerSummaryProps) => {
  const { breakdown, counts, post } = summary;
  const sample = describeSampleBrief(counts);
  return (
    <div className="flex min-w-0 flex-col gap-5 md:sticky md:top-8 md:gap-8">
      <PostCard post={post} now={now} isShort className="hidden md:flex" />
      <span className="flex items-center gap-2 text-xs text-muted-foreground md:hidden">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="sm"
          isInk
        />
        <span>
          @{post.authorHandle} · <span className="tabular-nums">{formatCount(post.viewCount)}</span>{' '}
          views
        </span>
      </span>
      <div className="flex flex-col gap-4 md:items-center md:text-center">
        <h1 className="flex flex-col gap-2 md:items-center">
          <span className="flex flex-wrap items-baseline gap-x-3 md:justify-center">
            <span className="text-7xl leading-none font-semibold tracking-tight text-buyer-text tabular-nums md:text-8xl">
              {formatCount(breakdown.couldBuy)}
            </span>{' '}
            <span className="text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
              could buy
            </span>
          </span>{' '}
          <span className="text-lg leading-snug font-medium text-muted-foreground md:text-xl">
            of <span className="tabular-nums">{formatCount(counts.engaged)}</span> who engaged.
          </span>
        </h1>
        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
          <p className="hidden md:block">
            Buyers for{' '}
            <b className="font-medium text-foreground">{describeSellsTo(summary.sellsTo)}</b>{' '}
            <SellsToChange sellsTo={summary.sellsTo} action={sortHref} />
          </p>
          <p>
            <SortedByTypeSafe />
            {sample !== null ? <span> · {sample}</span> : null}
          </p>
        </div>
      </div>
      <div className="hidden flex-col gap-5 md:flex">
        <div className="flex flex-col items-center gap-3">
          <UnlockButton href={unlockHref} couldBuy={breakdown.couldBuy} />
          <SignInNote />
        </div>
        <ShareActions
          shareURL={shareURL}
          shareText={shareText}
          isOutlined
          className="grid grid-cols-2 gap-2"
        />
      </div>
    </div>
  );
};
