import { buildShareText } from '@/lib/share';
import { answerGrid, answerRight } from '@/product/AnswerFrame';
import { pageColumn } from '@/product/PageColumn';
import { ShareActions } from '@/product/ShareActions';
import { StickyColumn } from '@/product/StickyColumn';
import type { PostSummary } from '@/types';
import { AnswerStage } from './AnswerStage';
import { AnswerSummary } from './AnswerSummary';
import { UnlockButton } from './UnlockButton';

type PublicAnswerProps = {
  summary: PostSummary;
  shareURL: string;
  /** Sign in with Cargo, coming back to the post unlocked in the app. */
  unlockHref: string;
  /** Where changing who they sell to goes. */
  sortHref: string;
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
  now
}: PublicAnswerProps) => {
  const shareText = buildShareText(summary);
  return (
    <>
      <section className={`${pageColumn} ${answerGrid}`}>
        <StickyColumn>
          <AnswerSummary
            summary={summary}
            shareURL={shareURL}
            shareText={shareText}
            unlockHref={unlockHref}
            sortHref={sortHref}
            now={now}
          />
        </StickyColumn>
        <div className={answerRight}>
          <AnswerStage summary={summary} unlockHref={unlockHref} />
        </div>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col border-t-2 border-window-edge bg-background px-4.5 pt-3 pb-5 md:hidden">
        <UnlockButton href={unlockHref} />
        <ShareActions
          shareURL={shareURL}
          shareText={shareText}
          isQuiet
          className="mt-2 justify-center"
        />
      </div>
    </>
  );
};
