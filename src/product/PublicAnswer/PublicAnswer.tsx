import { cn } from '@cargo-ai/ui/lib/utils';
import { formatCount } from '@/lib/format';
import { buildShareText } from '@/lib/share';
import { AnswerColumns } from '@/product/AnswerFrame';
import { AnswerStage } from '@/product/AnswerStage';
import { SAID_FOOTER } from '@/product/SaidList';
import { ShareActions } from '@/product/ShareActions';
import type { AuthorLink, PostSummary } from '@/types';
import { AnswerSummary } from './AnswerSummary';
import { AnswerViewed } from './AnswerViewed';
import { SignInNote } from './SignInNote';
import { UnlockButton } from './UnlockButton';
import { UnlockLink } from './UnlockLink';

type PublicAnswerProps = {
  summary: PostSummary;
  shareURL: string;
  /** Sign in with Cargo, coming back to the post unlocked in the app. */
  unlockHref: string;
  /** Where changing who they sell to goes. */
  sortHref: string;
  /** The author's page, when Lurka answered more of their posts. */
  authorLink: AuthorLink | null;
  now: number;
};

/**
 * The public answer: the post and how many could buy on the left, and on the right Jev's sort
 * as windows (the buyers as made-up faces, everyone else by group, what the buyers said). Signing
 * in to see who they are is the main action, under the number on a computer and pinned to the
 * bottom on a phone.
 */
export const PublicAnswer = ({
  summary,
  shareURL,
  unlockHref,
  sortHref,
  authorLink,
  now
}: PublicAnswerProps) => {
  const shareText = buildShareText(summary);
  return (
    <>
      <AnswerViewed summary={summary} />
      <AnswerColumns
        status={`${formatCount(summary.breakdown.couldBuy)} could buy, of ${formatCount(summary.counts.engaged)} who engaged.`}
        left={
          <AnswerSummary
            summary={summary}
            shareURL={shareURL}
            shareText={shareText}
            unlockHref={unlockHref}
            sortHref={sortHref}
            authorLink={authorLink}
            now={now}
          />
        }
        right={
          <AnswerStage
            summary={summary}
            saidFooter={(hidden) =>
              hidden > 0 ? (
                <UnlockLink
                  href={unlockHref}
                  className={cn(SAID_FOOTER, 'transition-colors hover:bg-buyer-subtle')}
                >
                  <span className="tabular-nums">{formatCount(hidden)}</span> more, with names and
                  how to reach them
                </UnlockLink>
              ) : null
            }
          />
        }
      />
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col border-t-2 border-window-edge bg-background px-4.5 pt-3 pb-5 md:hidden">
        <span className="mb-2 text-center">
          <SignInNote isShort />
        </span>
        <UnlockButton href={unlockHref} />
        <ShareActions shareURL={shareURL} shareText={shareText} className="mt-2 justify-center" />
      </div>
    </>
  );
};
