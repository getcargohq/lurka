import { cn } from '@cargo-ai/ui/lib/utils';
import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { CheckIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { feedLabels, feedLength, getReadingSteps, getReadShare } from '@/lib/reading';
import { TypeSafeName } from '@/product/Brand';
import { Crowd, CrowdLegend } from '@/product/Crowd';
import { PostCard } from '@/product/PostCard';
import { TiltCard } from '@/product/TiltCard';
import type { Breakdown, FeedItem, PostCard as PostCardData, ReadProgress } from '@/types';

type PostReadingProps = {
  post: PostCardData | null;
  progress: ReadProgress | null;
  now: number;
  /** In the app the page frame already sets the width and padding. */
  isInApp?: boolean;
};

/**
 * The read as it goes: the post, how many could buy so far, the four steps, and the crowd
 * filling in with a feed of what Jev made of each person, never who they are.
 */
export const PostReading = ({ post, progress, now, isInApp = false }: PostReadingProps) => {
  const people = progress !== null ? progress.peopleCount : 0;
  const buyers = progress !== null ? progress.buyerCount : 0;
  const setAside = progress !== null ? progress.setAsideCount : 0;
  const sorted = progress !== null ? progress.sortedCount : 0;
  const breakdown: Breakdown = {
    couldBuy: buyers,
    creators: 0,
    engineers: 0,
    botsAndPromoters: setAside,
    others: Math.max(0, people - buyers - setAside)
  };
  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'grid items-center gap-8 md:grid-cols-2 md:gap-12',
        isInApp === true ? 'py-2' : 'mx-auto max-w-6xl px-4.5 pt-4 pb-14 md:px-8 md:pt-6'
      )}
    >
      <div className="flex min-w-0 flex-col gap-5.5">
        {post !== null ? (
          <PostCard post={post} now={now} isShort />
        ) : (
          <Skeleton className="h-32 rounded-2xl" />
        )}
        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-muted-foreground tabular-nums">
            {people > 0
              ? `Read ${formatCount(sorted)} of ${formatCount(people)} people`
              : 'Reading the post'}
          </span>
          <h1 className="text-5xl leading-none font-semibold tracking-tighter">
            <span className="tabular-nums">{formatCount(buyers)}</span> could buy
            <br />
            <span className="text-buyer-text">so far.</span>
          </h1>
        </div>
        <ol className="flex flex-col gap-3.5 rounded-2xl border bg-card px-5 py-4.5">
          {getReadingSteps(progress).map((step, index) => (
            <li
              key={step.label}
              className={cn(
                'flex items-center gap-3 text-sm',
                step.state === 'next' ? 'text-muted-foreground' : 'text-foreground',
                step.state === 'now' ? 'font-medium' : null
              )}
              aria-current={step.state === 'now' ? 'step' : undefined}
            >
              <StepDot state={step.state} />
              <span className="flex-1">
                {index === 1 ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    Sorting each person with <TypeSafeName />
                  </span>
                ) : (
                  step.label
                )}
              </span>
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {step.note}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">
          Usually under a minute, a couple for big launches. You can close this tab: the link keeps
          the answer.
        </p>
      </div>
      <TiltCard className="min-w-0">
        <div className="dark flex min-w-0 flex-col gap-4 rounded-3xl bg-background dark:bg-card dark:ring-1 dark:ring-edge p-5.5">
          <div className="flex items-end justify-between">
            <span className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Everyone who engaged</span>
              <b className="text-4xl leading-none font-semibold tabular-nums">
                {formatCount(people)}
              </b>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="text-xs text-muted-foreground">Could buy</span>
              <b className="text-4xl leading-none font-semibold text-buyer tabular-nums">
                {formatCount(buyers)}
              </b>
            </span>
          </div>
          <Crowd breakdown={breakdown} columns={20} readShare={getReadShare(progress)} />
          <CrowdLegend />
          <Feed items={progress !== null ? progress.feed : []} />
        </div>
      </TiltCard>
    </section>
  );
};

const StepDot = ({ state }: { state: 'done' | 'now' | 'next' }) => {
  if (state === 'done') {
    return (
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-foreground">
        <CheckIcon className="size-3 text-background" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  }
  if (state === 'now') {
    return (
      <span
        className="size-5 shrink-0 animate-spin rounded-full border-2 border-foreground border-r-transparent"
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className="size-5 shrink-0 rounded-full border border-dashed border-foreground/25"
      aria-hidden="true"
    />
  );
};

const verdictClasses: Record<FeedItem['verdict'], string> = {
  couldBuy: 'text-buyer',
  creator: 'text-muted-foreground',
  setAside: 'text-faint',
  other: 'text-muted-foreground'
};

/** Always as tall as a full feed, so the card keeps its height while lines arrive. */
const Feed = ({ items }: { items: FeedItem[] }) => (
  <ul className="flex flex-col gap-1.5" aria-label="Latest people sorted">
    {items.map((item, index) => (
      <li
        // biome-ignore lint/suspicious/noArrayIndexKey: the feed is a window of the latest lines
        key={`${index}-${item.description}`}
        className="flex animate-in items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-sm fade-in"
      >
        <span className="min-w-0 flex-1 truncate text-secondary-foreground">
          {item.description}
        </span>
        <span className={cn('text-xs font-semibold', verdictClasses[item.verdict])}>
          {feedLabels[item.verdict]}
        </span>
      </li>
    ))}
    <li className="flex items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-sm opacity-45">
      <span className="text-secondary-foreground">Reading…</span>
    </li>
    {Array.from({ length: feedLength - items.length }, (_, index) => (
      <li
        // biome-ignore lint/suspicious/noArrayIndexKey: empty slots have nothing else to key on
        key={`slot-${index}`}
        className="flex items-center gap-2.5 rounded-xl border border-dashed px-3 py-2.5 text-sm opacity-30"
        aria-hidden="true"
      >
        <span>&nbsp;</span>
      </li>
    ))}
  </ul>
);
