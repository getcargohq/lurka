import { Button } from '@cargo-ai/ui/primitives/button';
import { formatCount } from '@/lib/format';
import { buildShareText } from '@/lib/share';
import { BlurredBuyerRow } from '@/product/BlurredBuyerRow';
import { Crowd } from '@/product/Crowd';
import { ShareActions } from '@/product/ShareActions';
import { TiltCard } from '@/product/TiltCard';
import type { PostSummary } from '@/types';
import { AnswerSummary } from './AnswerSummary';
import { SignInNote } from './SignInNote';
import { UnlockLink } from './UnlockLink';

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
 * The public answer: how many engaged and how many could buy, the crowd, and the buyers as
 * blurred rows with a paraphrase of what they said. Signing in to see who they are is the main
 * action, beside the number on a computer and pinned to the bottom on a phone.
 */
export const PublicAnswer = ({
  summary,
  shareURL,
  unlockHref,
  sortHref,
  now
}: PublicAnswerProps) => {
  const { breakdown } = summary;
  const shareText = buildShareText(summary);
  const hidden = Math.max(0, breakdown.couldBuy - summary.previews.length);
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-start gap-6 px-4.5 pt-1 pb-32 md:grid-cols-2 md:gap-10 md:px-8 md:pt-6 md:pb-12">
        <AnswerSummary
          summary={summary}
          shareURL={shareURL}
          shareText={shareText}
          unlockHref={unlockHref}
          sortHref={sortHref}
          now={now}
        />
        <div className="flex min-w-0 flex-col gap-4">
          <TiltCard className="min-w-0">
            <div className="dark flex flex-col gap-3.5 rounded-3xl bg-background dark:bg-card dark:ring-1 dark:ring-edge p-3.5 md:p-5">
              <Crowd breakdown={breakdown} columns={20} />
              <dl className="grid grid-cols-3 gap-2 md:grid-cols-4">
                <Figure value={breakdown.couldBuy} label="could buy" isBuyer />
                <Figure value={breakdown.creators} label="creators" />
                <span className="hidden md:block">
                  <Figure value={breakdown.engineers} label="engineers" />
                </span>
                <span className="hidden md:block">
                  <Figure
                    value={breakdown.others + breakdown.botsAndPromoters}
                    label="others, bots, promoters"
                  />
                </span>
                <span className="md:hidden">
                  <Figure
                    value={breakdown.engineers + breakdown.others + breakdown.botsAndPromoters}
                    label="others"
                  />
                </span>
              </dl>
            </div>
          </TiltCard>
          <section
            aria-labelledby="buyers-heading"
            className="flex flex-col overflow-hidden rounded-2xl border bg-card"
          >
            <div className="flex h-12 items-center justify-between border-b px-4">
              <h2 id="buyers-heading" className="text-sm font-semibold">
                The {formatCount(breakdown.couldBuy)} who could buy
              </h2>
              <span className="text-xs text-muted-foreground">Most engaged first</span>
            </div>
            <ul>
              {summary.previews.map((preview, index) => (
                <BlurredBuyerRow
                  key={`${preview.role}-${preview.said}`}
                  preview={preview}
                  index={index}
                />
              ))}
            </ul>
            <div className="flex flex-col items-center gap-2.5 bg-background px-4 pt-4.5 pb-5 text-center">
              {hidden > 0 ? (
                <span className="text-sm text-secondary-foreground">
                  + {formatCount(hidden)} more, with who they are and how to reach them
                </span>
              ) : null}
              <span className="md:hidden">
                <SignInNote />
              </span>
            </div>
          </section>
        </div>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 border-t bg-background px-4.5 pt-3 pb-6 md:hidden">
        <Button asChild size="lg" className="w-full">
          <UnlockLink href={unlockHref}>See who they are</UnlockLink>
        </Button>
        <ShareActions shareURL={shareURL} shareText={shareText} hasCopy={false} isFullWidth />
      </div>
    </>
  );
};

const Figure = ({
  value,
  label,
  isBuyer = false
}: {
  value: number;
  label: string;
  isBuyer?: boolean;
}) => (
  <div className="flex flex-col gap-0.5">
    <dt className="order-2 text-xs text-muted-foreground">{label}</dt>
    <dd
      className={
        isBuyer === true
          ? 'text-xl font-semibold text-buyer tabular-nums'
          : 'text-xl font-semibold tabular-nums'
      }
    >
      {formatCount(value)}
    </dd>
  </div>
);
