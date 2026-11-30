import { formatCount } from '@/lib/format';
import { describeSampleBrief } from '@/lib/summary';
import { SortedByJev } from '@/product/Brand';
import { PostWindow } from '@/product/PostWindow';
import { ShareActions } from '@/product/ShareActions';
import type { PostSummary } from '@/types';
import { RefreshAnswer } from './RefreshAnswer';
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
 * who they were sorted for, and the next step. On a phone the next step is the pinned bar.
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
    <div className="flex min-w-0 flex-col gap-6 md:gap-7">
      <PostWindow post={post} hasViews className="w-full max-w-md" />
      <div className="flex flex-col gap-4">
        <h1 className="flex flex-col">
          <span className="text-8xl leading-none font-semibold tracking-tighter text-buyer-text tabular-nums lg:text-9xl">
            {formatCount(breakdown.couldBuy)}
          </span>{' '}
          <span className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-balance lg:text-3xl">
            could buy,{' '}
            <span className="text-muted-foreground">
              of <span className="tabular-nums">{formatCount(counts.engaged)}</span> who engaged.
            </span>
          </span>
        </h1>
        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <SellsToChange sellsTo={summary.sellsTo} action={sortHref} isInline />
          <SortedByJev />
          {sample !== null ? <p>From {sample}</p> : null}
          <RefreshAnswer postID={post.postID} judgedAt={summary.judgedAt} now={now} />
        </div>
      </div>
      <div className="hidden md:flex">
        <div className="flex max-w-md flex-col">
          <UnlockButton href={unlockHref} />
          <span className="mt-2">
            <SignInNote />
          </span>
          <ShareActions shareURL={shareURL} shareText={shareText} isQuiet className="mt-6" />
        </div>
      </div>
    </div>
  );
};
