import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { formatCount, formatOrdinal } from '@/lib/format';
import { getDoneJevLine, getDoneJevRows } from '@/lib/jevRows';
import { getBreakdownGroups, getPendingGroups } from '@/lib/notBuyers';
import { HOME_PATH } from '@/lib/routes';
import { StateView } from '@/product/StateView';
import type { AuthorLink, PostSummary } from '@/types';
import { AuthorPostsLink } from './AuthorPostsLink';
import { CheckAgainButton } from './CheckAgainButton';
import { RefreshAnswer } from './RefreshAnswer';
import { SellsToChange } from './SellsToChange';

const WAITING_NOTE = 'What buyers said shows when the read is done';

/** Nobody on the post could buy: who was there instead, and where buyers show up. */
export const NoBuyersState = ({
  summary,
  sortHref,
  authorLink,
  now
}: {
  summary: PostSummary;
  sortHref: string;
  authorLink: AuthorLink | null;
  now: number;
}) => (
  <StateView
    postID={summary.post.postID}
    post={summary.post}
    title={
      <>
        <span className="tabular-nums">{formatCount(summary.counts.engaged)}</span> engaged.
        <br />
        <span className="text-buyer-text">None could buy, yet.</span>
      </>
    }
    text="Most people on this post are creators and other builders. That is normal for a tips post: launch posts and product walkthroughs are where buyers show up."
    actions={
      <>
        <Button asChild size="lg">
          <Link href={HOME_PATH}>Check a launch post</Link>
        </Button>
        <SellsToChange
          sellsTo={summary.sellsTo}
          action={sortHref}
          label="Change who you sell to"
          isButton
        />
        <RefreshAnswer postID={summary.post.postID} judgedAt={summary.judgedAt} now={now} />
        {authorLink !== null ? (
          <span className="text-sm text-muted-foreground">
            <AuthorPostsLink post={summary.post} link={authorLink} />
          </span>
        ) : null}
      </>
    }
    jevLine={getDoneJevLine(summary)}
    jevShare={1}
    jevRows={getDoneJevRows(summary)}
    groups={getBreakdownGroups(summary.breakdown)}
    saidNote="Nobody here could buy, so nobody is quoted"
  />
);

const QUEUED_MESSAGE = 'It starts on its own; keep this tab open or come back to this link.';

const BUDGET_SPENT_MESSAGE =
  'Today’s free checks are spent; yours is saved and starts after midnight UTC. Sign in to check it now in your own workspace.';

/**
 * The post waits for a free slot, or for tomorrow's budget: its place in line, and the way to
 * check it now in the visitor's own workspace.
 */
export const QueuedState = ({
  postID,
  place,
  isBudgetSpent,
  unlockHref
}: {
  postID: string;
  place: number;
  isBudgetSpent: boolean;
  unlockHref: string;
}) => (
  <StateView
    postID={postID}
    post={null}
    title={
      <>
        You are <span className="tabular-nums">{formatOrdinal(place)}</span>
        <br />
        <span className="text-muted-foreground">in line.</span>
      </>
    }
    text={isBudgetSpent === true ? BUDGET_SPENT_MESSAGE : QUEUED_MESSAGE}
    actions={
      <Button asChild variant={isBudgetSpent === true ? 'default' : 'outline'} size="lg">
        <Link href={unlockHref}>Check it in your own workspace</Link>
      </Button>
    }
    jevLine={
      isBudgetSpent === true
        ? `Waiting for tomorrow, place ${formatCount(place)}`
        : `Waiting in line, place ${formatCount(place)}`
    }
    groups={getPendingGroups(null)}
    saidNote={WAITING_NOTE}
  />
);

/** X would not give the post, or the read failed: nothing was spent, try again or another. */
export const NotReadState = ({ postID, message }: { postID: string; message: string }) => (
  <StateView
    postID={postID}
    post={null}
    title={
      <>
        X did not answer
        <br />
        <span className="text-muted-foreground">this time.</span>
      </>
    }
    text={`Nothing was used from your credits. ${message}`}
    actions={
      <>
        <CheckAgainButton postID={postID} />
        <Button asChild variant="outline" size="lg">
          <Link href={HOME_PATH}>Check another post</Link>
        </Button>
      </>
    }
    jevLine="Could not read this post"
    groups={getPendingGroups(null)}
    saidNote="Nothing was read, and nothing was used"
  />
);
