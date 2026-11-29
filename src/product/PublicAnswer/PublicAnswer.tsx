import { CargoMark } from '@cargo-ai/ui/components/cargo-mark';
import { Button } from '@cargo-ai/ui/primitives/button';
import { ChevronRightIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { buildShareText } from '@/lib/share';
import { describeSample, describeSellsTo } from '@/lib/summary';
import { BlurredBuyerRow } from '@/product/BlurredBuyerRow';
import { SortedByTypeSafe } from '@/product/Brand';
import { Crowd } from '@/product/Crowd';
import { PersonAvatar } from '@/product/PersonAvatar';
import { PostCard } from '@/product/PostCard';
import { ShareActions } from '@/product/ShareActions';
import { TiltCard } from '@/product/TiltCard';
import type { PostSummary } from '@/types';
import { SellsToChange } from './SellsToChange';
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
 * blurred rows with a paraphrase of what they said. Names wait for sign-in.
 */
export const PublicAnswer = ({
  summary,
  shareURL,
  unlockHref,
  sortHref,
  now
}: PublicAnswerProps) => {
  const { breakdown, counts, post } = summary;
  const shareText = buildShareText(summary);
  const hidden = Math.max(0, breakdown.couldBuy - summary.previews.length);
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-start gap-6 px-4.5 pt-1 pb-32 md:grid-cols-2 md:gap-10 md:px-8 md:pt-6 md:pb-12">
        <div className="flex min-w-0 flex-col gap-3.5 md:sticky md:top-8 md:gap-5">
          <UnlockLink
            href={unlockHref}
            className="hidden h-7.5 w-fit items-center gap-2 rounded-full border bg-card py-0.5 pr-3 pl-0.5 text-xs font-medium md:inline-flex"
          >
            <span className="inline-flex h-6.5 items-center rounded-full bg-foreground px-2.5 text-background">
              @{post.authorHandle}?
            </span>
            Is this your post? See who they are, free
            <ChevronRightIcon className="size-3.5 text-faint" aria-hidden="true" />
          </UnlockLink>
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
              @{post.authorHandle} ·{' '}
              <span className="tabular-nums">{formatCount(post.viewCount)}</span> views
            </span>
          </span>
          <h1 className="flex flex-col gap-2 md:gap-3">
            <span className="text-8xl leading-none font-semibold tracking-tighter text-buyer-text tabular-nums md:text-9xl">
              {formatCount(breakdown.couldBuy)}
            </span>
            <span className="text-2xl leading-tight font-semibold tracking-tight text-balance md:text-4xl">
              could buy, of <span className="tabular-nums">{formatCount(counts.engaged)}</span> who
              engaged.
            </span>
          </h1>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-secondary-foreground">
            <span className="hidden md:inline">
              Buyers for{' '}
              <b className="font-semibold text-foreground">{describeSellsTo(summary.sellsTo)}</b>
            </span>
            <span className="hidden md:inline">
              <SellsToChange sellsTo={summary.sellsTo} action={sortHref} />
            </span>
            <span className="inline-flex h-6 items-center rounded-full border bg-card px-2.5 text-xs">
              <SortedByTypeSafe />
            </span>
          </div>
          {describeSample(counts) !== null ? (
            <p className="text-xs text-muted-foreground">{describeSample(counts)}</p>
          ) : null}
          <ShareActions shareURL={shareURL} shareText={shareText} className="hidden md:flex" />
        </div>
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
              <Button asChild size="lg" className="hidden w-full md:inline-flex">
                <UnlockLink href={unlockHref}>See who they are, free</UnlockLink>
              </Button>
              <SignInNote />
            </div>
          </section>
        </div>
      </section>
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 border-t bg-background px-4.5 pt-3 pb-6 md:hidden">
        <Button asChild size="lg" className="w-full">
          <UnlockLink href={unlockHref}>See who they are, free</UnlockLink>
        </Button>
        <ShareActions shareURL={shareURL} shareText={shareText} hasCopy={false} isSecondary />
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

/** What "Share the number" posts on X above the link: the number first, then the invitation. */
/** One click with Cargo, said as plainly as the button. */
export const SignInNote = () => (
  <span className="inline-flex flex-wrap items-center justify-center gap-1 text-xs text-muted-foreground">
    One click with your
    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
      <CargoMark className="h-3.5 w-auto" />
      Cargo
    </span>
    account, or create one free. Nothing is posted. By continuing you agree to Cargo's{' '}
    <a href="/terms" className="underline underline-offset-2 hover:text-foreground">
      Terms
    </a>{' '}
    and{' '}
    <a href="/privacy" className="underline underline-offset-2 hover:text-foreground">
      Privacy Policy
    </a>
    .
  </span>
);
