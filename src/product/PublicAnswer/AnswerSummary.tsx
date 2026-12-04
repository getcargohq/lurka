import { formatCount } from '@/lib/format';
import { describeSampleBrief } from '@/lib/summary';
import { SortedByJev } from '@/product/Brand';
import { PostStatement } from '@/product/PostStatement';
import { ShareActions } from '@/product/ShareActions';
import type { AuthorLink, PostSummary } from '@/types';
import { AuthorPostsLink } from './AuthorPostsLink';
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
  authorLink: AuthorLink | null;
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
  authorLink,
  now
}: AnswerSummaryProps) => {
  const { breakdown, counts, post } = summary;
  const sample = describeSampleBrief(counts);
  return (
    <PostStatement
      postID={post.postID}
      post={post}
      number={formatCount(breakdown.couldBuy)}
      sentence={
        <>
          could buy,{' '}
          <span className="text-muted-foreground">
            of <span className="tabular-nums">{formatCount(counts.engaged)}</span> who engaged.
          </span>
        </>
      }
    >
      <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
        <SellsToChange sellsTo={summary.sellsTo} action={sortHref} isInline />
        <SortedByJev />
        {sample !== null ? <p>From {sample}</p> : null}
        <RefreshAnswer postID={post.postID} judgedAt={summary.judgedAt} now={now} />
        {authorLink !== null ? <AuthorPostsLink post={post} link={authorLink} /> : null}
      </div>
      <div className="hidden max-w-md flex-col md:flex">
        <UnlockButton href={unlockHref} />
        <span className="mt-2">
          <SignInNote />
        </span>
        <ShareActions shareURL={shareURL} shareText={shareText} className="mt-6" />
      </div>
    </PostStatement>
  );
};
