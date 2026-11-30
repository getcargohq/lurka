import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatCount, formatOrdinal } from '@/lib/format';
import { homePath } from '@/lib/routes';
import { TypeSafeIcon } from '@/product/Brand';
import { pageColumn } from '@/product/PageColumn';
import { Window } from '@/product/Window';
import type { PostSummary } from '@/types';
import { CheckAgainButton } from './CheckAgainButton';
import { RefreshAnswer } from './RefreshAnswer';
import { SellsToChange } from './SellsToChange';

type StateCardProps = {
  title: ReactNode;
  accent: string;
  /** Pink only when the line is about buyers; anything else stays in the muted ink. */
  isAboutBuyers: boolean;
  text: string;
  children: ReactNode;
  extra?: ReactNode;
};

const StateCard = ({ title, accent, isAboutBuyers, text, children, extra }: StateCardProps) => (
  <section className={`${pageColumn} pt-4 pb-14 md:pt-8`}>
    <Window
      label="Jev 1.0"
      icon={<TypeSafeIcon className="h-2.75" />}
      shadow="md"
      className="mx-auto max-w-2xl"
      bodyClassName="flex flex-col gap-4 p-6 font-sans text-base md:p-7"
    >
      <h1 className="text-3xl leading-tight font-semibold tracking-tight">
        {title}
        <br />
        <span className={isAboutBuyers === true ? 'text-buyer-text' : 'text-muted-foreground'}>
          {accent}
        </span>
      </h1>
      <p className="text-sm leading-relaxed text-secondary-foreground">{text}</p>
      {extra}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </Window>
  </section>
);

/** Nobody on the post could buy: who was there instead, and where buyers show up. */
export const NoBuyersState = ({
  summary,
  sortHref,
  now
}: {
  summary: PostSummary;
  sortHref: string;
  now: number;
}) => {
  const { breakdown } = summary;
  const rows = [
    { label: 'Creators and other builders', count: breakdown.creators + breakdown.others },
    { label: 'Engineers', count: breakdown.engineers },
    { label: 'Bots and paid promoters', count: breakdown.botsAndPromoters }
  ];
  return (
    <StateCard
      title={
        <>
          <span className="tabular-nums">{formatCount(summary.counts.engaged)}</span> engaged.
        </>
      }
      accent="None could buy, yet."
      isAboutBuyers
      text="Most people on this post are creators and other builders. That is normal for a tips post: launch posts and product walkthroughs are where buyers show up."
      extra={
        <dl className="flex flex-col gap-2 border border-window-edge bg-card p-3.5 font-mono text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between">
              <dt className="text-secondary-foreground">{row.label}</dt>
              <dd className="font-semibold tabular-nums">{formatCount(row.count)}</dd>
            </div>
          ))}
        </dl>
      }
    >
      <Button asChild size="lg">
        <Link href={homePath}>Check a launch post</Link>
      </Button>
      <SellsToChange
        sellsTo={summary.sellsTo}
        action={sortHref}
        label="Change who you sell to"
        isButton
      />
      <RefreshAnswer postID={summary.post.postID} judgedAt={summary.judgedAt} now={now} />
    </StateCard>
  );
};

const queuedMessage = 'It starts on its own; keep this tab open or come back to this link.';

const budgetSpentMessage =
  'Today’s free checks are spent; yours is saved and starts after midnight UTC. Sign in to check it now in your own workspace.';

/**
 * The post waits for a free slot, or for tomorrow's budget: its place in line, and the way to
 * check it now in the visitor's own workspace.
 */
export const QueuedState = ({
  place,
  isBudgetSpent,
  unlockHref
}: {
  place: number;
  isBudgetSpent: boolean;
  unlockHref: string;
}) => (
  <StateCard
    title={
      <>
        You are <span className="tabular-nums">{formatOrdinal(place)}</span>
      </>
    }
    accent="in line."
    isAboutBuyers={false}
    text={isBudgetSpent === true ? budgetSpentMessage : queuedMessage}
  >
    <Button asChild variant={isBudgetSpent === true ? 'default' : 'outline'} size="lg">
      <Link href={unlockHref}>Check it in your own workspace</Link>
    </Button>
  </StateCard>
);

/** X would not give the post, or the read failed: nothing was spent, try again or another. */
export const NotReadState = ({ postID, message }: { postID: string; message: string }) => (
  <StateCard
    title="X did not answer"
    accent="this time."
    isAboutBuyers={false}
    text={`Nothing was used from your credits. ${message}`}
  >
    <CheckAgainButton postID={postID} />
    <Button asChild variant="outline" size="lg">
      <Link href={homePath}>Check another post</Link>
    </Button>
  </StateCard>
);
