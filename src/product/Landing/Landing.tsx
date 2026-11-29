import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@cargo-ai/ui/primitives/accordion';
import {
  ArrowRightIcon,
  CircleHelpIcon,
  EyeOffIcon,
  HistoryIcon,
  LockIcon,
  MailIcon,
  MessageCircleIcon,
  MessageSquareOffIcon,
  PhoneIcon,
  QuoteIcon,
  Repeat2Icon,
  Share2Icon,
  ShieldCheckIcon,
  TrophyIcon,
  WorkflowIcon
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { describeReadAge, formatCompact, formatCount, summarizePostText } from '@/lib/format';
import { publicConfig } from '@/lib/lurkaConfig';
import { buildResultPath, leaderboardPath } from '@/lib/routes';
import { BlurredBuyerRow } from '@/product/BlurredBuyerRow';
import { SortedByTypeSafe, TypeSafeName, XLogo } from '@/product/Brand';
import { Crowd } from '@/product/Crowd';
import { PersonAvatar } from '@/product/PersonAvatar';
import { TiltCard } from '@/product/TiltCard';
import type { Leaderboard, PostSummary } from '@/types';
import { AgentSection } from './AgentSection';
import { PasteBox } from './PasteBox';
import { SectionTag } from './SectionTag';

type LandingProps = {
  /** The latest public read with the most people who could buy, or null before the first. */
  featured: PostSummary | null;
  /** Other recent public reads with buyers, newest first. */
  others: PostSummary[];
  /** Posts checked publicly in the last seven days. */
  weeklyCheckCount: number;
  /** This week's board: its top three show on the page. */
  board: Leaderboard;
  now: number;
};

/** The public home page: the paste box, a real answer as proof, recent answers, and the FAQ. */
export const Landing = ({ featured, others, weeklyCheckCount, board, now }: LandingProps) => (
  <>
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-4 pb-14 md:grid-cols-2 md:gap-14 md:px-8 md:pt-12 md:pb-20">
      <div className="flex min-w-0 flex-col gap-5 md:gap-6">
        <h1 className="text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
          Find <span className="text-buyer-text">buyers</span> lurking in your audience.
        </h1>
        <p className="max-w-md text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg">
          Paste a post on X. Lurka reads everyone who replied, reposted or quoted it and tells you
          how many could buy from you. About a minute, free, no sign-up.
        </p>
        <PasteBox />
        {featured !== null ? (
          <Link
            href={buildResultPath(featured.post.postID)}
            className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
          >
            No post handy? See a real answer
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
        <HeroProof board={board} weeklyCheckCount={weeklyCheckCount} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <SortedByTypeSafe />
          <span>Nobody is named until you sign in</span>
        </div>
      </div>
      {featured !== null ? (
        <TiltCard className="min-w-0">
          <ProofCard summary={featured} now={now} />
        </TiltCard>
      ) : (
        <TiltCard className="min-w-0">
          <FirstAnswerCard />
        </TiltCard>
      )}
    </section>
    {others.length > 0 ? <RecentReads summaries={others} now={now} /> : null}
    <HowItWorks />
    {featured !== null ? <ShareCardSection summary={featured} /> : null}
    <BoardTeaser board={board} />
    <AgentSection />
    <PrivacyPanel />
    <Questions />
  </>
);

/** Authors whose faces stand for this week's checks under the paste box. */
const heroProofFaces = 5;

/**
 * Proof under the paste box: the faces of this week's checked posts and what was found in them,
 * linking to the board. Nothing shows before the week's first post with a buyer.
 */
const HeroProof = ({
  board,
  weeklyCheckCount
}: {
  board: Leaderboard;
  weeklyCheckCount: number;
}) => {
  if (board.posts.length === 0) return null;
  const buyers = board.posts.reduce((sum, entry) => sum + entry.couldBuy, 0);
  const engaged = board.posts.reduce((sum, entry) => sum + entry.engaged, 0);
  const posts = Math.max(weeklyCheckCount, board.posts.length);
  return (
    <Link
      href={leaderboardPath}
      className="group flex w-fit max-w-full items-center gap-3 rounded-2xl border bg-card py-1.5 pr-4 pl-1.5 shadow-sm sm:rounded-full"
    >
      <span className="flex shrink-0 -space-x-2">
        {board.posts.slice(0, heroProofFaces).map((entry) => (
          <PersonAvatar
            key={entry.post.postID}
            name={entry.post.authorName !== '' ? entry.post.authorName : entry.post.authorHandle}
            seed={entry.post.authorHandle}
            picture={entry.post.authorImageURL}
            size="sm"
            isInk
            className="ring-2 ring-card"
          />
        ))}
      </span>
      <span className="min-w-0 text-sm text-pretty text-secondary-foreground">
        <b className="font-semibold text-buyer-text tabular-nums">{formatCount(buyers)}</b>{' '}
        {buyers === 1 ? 'buyer' : 'buyers'} found among{' '}
        <b className="font-semibold text-foreground tabular-nums">{formatCount(engaged)}</b> people,
        in <span className="tabular-nums">{formatCount(posts)}</span>{' '}
        {posts === 1 ? 'post' : 'posts'} this week
      </span>
      <ArrowRightIcon
        className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
};

/**
 * What people post: the answer's own card for X, so the reward is visible before anyone pastes
 * a link. It is the real card of the post shown as proof above.
 */
const ShareCardSection = ({ summary }: { summary: PostSummary }) => (
  <section aria-labelledby="share-heading" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
    <div className="grid items-center gap-8 rounded-3xl border bg-card p-6 md:grid-cols-5 md:gap-12 md:p-10">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-2">
        <SectionTag icon={Share2Icon}>Share</SectionTag>
        <h2
          id="share-heading"
          className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          Post your number
        </h2>
        <p className="max-w-md text-pretty text-secondary-foreground">
          Every answer comes with a card made for X: how many could buy, out of everyone who
          engaged. People see it in their feed and check their own post.
        </p>
        <Link
          href={buildResultPath(summary.post.postID)}
          className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
        >
          See this answer
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      {/* biome-ignore lint/performance/noImgElement: a generated share card, already sized for X */}
      <img
        src={`${buildResultPath(summary.post.postID)}/opengraph-image`}
        alt={`The share card: ${formatCount(summary.breakdown.couldBuy)} could buy, of ${formatCount(summary.counts.engaged)} who engaged with @${summary.post.authorHandle}'s post.`}
        width={1200}
        height={630}
        loading="lazy"
        className="h-auto w-full min-w-0 rounded-2xl border md:col-span-3"
      />
    </div>
  </section>
);

/** This week's top three, and a way to the full board: a reason to check before Monday. */
const BoardTeaser = ({ board }: { board: Leaderboard }) => {
  const shown = board.posts.slice(0, 3);
  const openSpots = Math.max(0, 3 - shown.length);
  return (
    <section aria-labelledby="board-heading" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-3">
          <SectionTag icon={TrophyIcon}>Leaderboard</SectionTag>
          <h2
            id="board-heading"
            className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
          >
            This week's board
          </h2>
        </div>
        <Link
          href={leaderboardPath}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
        >
          See the full board
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-2 max-w-xl text-pretty text-secondary-foreground">
        The posts that reached the most people who could buy. It starts over every Monday.
      </p>
      <ol className="mt-5 overflow-hidden rounded-2xl border bg-card">
        {shown.map((entry) => (
          <li
            key={entry.post.postID}
            className="relative flex items-center gap-3 border-b px-4 py-3.5 last:border-b-0 md:px-5"
          >
            <span
              className={
                entry.rank === 1
                  ? 'w-5 text-sm font-semibold text-buyer-text tabular-nums'
                  : 'w-5 text-sm font-semibold text-muted-foreground tabular-nums'
              }
            >
              {entry.rank}
            </span>
            <PersonAvatar
              name={entry.post.authorName !== '' ? entry.post.authorName : entry.post.authorHandle}
              seed={entry.post.authorHandle}
              picture={entry.post.authorImageURL}
              size="md"
              isInk
            />
            <span className="flex min-w-0 flex-1 flex-col leading-snug">
              <Link
                href={buildResultPath(entry.post.postID)}
                className="truncate rounded-sm text-sm font-semibold after:absolute after:inset-0 hover:underline"
              >
                @{entry.post.authorHandle}
              </Link>
              <span className="truncate text-xs text-muted-foreground">
                {summarizePostText(entry.post.text, 80)}
              </span>
            </span>
            <span className="flex items-baseline gap-1.5">
              <b className="text-lg font-semibold text-buyer-text tabular-nums">
                {formatCount(entry.couldBuy)}
              </b>
              <span className="text-xs text-muted-foreground">could buy</span>
            </span>
          </li>
        ))}
        {Array.from({ length: openSpots }, (_, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: open spots have nothing else to key on
            key={`open-${index}`}
            className="flex items-center gap-3 border-b px-4 py-3.5 text-sm text-muted-foreground last:border-b-0 md:px-5"
          >
            <span className="w-5 font-semibold tabular-nums">{shown.length + index + 1}</span>
            <span
              className="size-8 shrink-0 rounded-full border border-dashed"
              aria-hidden="true"
            />
            Open spot. Paste your post above.
          </li>
        ))}
      </ol>
    </section>
  );
};

/** A real public answer: the views, the number who could buy, the crowd, and blurred rows. */
const ProofCard = ({ summary, now }: { summary: PostSummary; now: number }) => {
  const { post, breakdown, counts } = summary;
  return (
    <Link
      href={buildResultPath(post.postID)}
      className="group dark flex min-w-0 flex-col gap-5 rounded-3xl bg-background p-5 text-foreground shadow-lg ring-1 ring-edge focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground md:p-7 dark:bg-card"
      aria-label={`@${post.authorHandle}'s post: ${formatCount(breakdown.couldBuy)} of ${formatCount(counts.engaged)} people could buy. See the answer`}
    >
      <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="md"
          isInk
        />
        <span className="flex min-w-0 flex-col leading-tight">
          <b className="truncate text-sm font-semibold text-foreground">@{post.authorHandle}</b>
          <span className="truncate">{summarizePostText(post.text, 56)}</span>
        </span>
      </div>
      <div className="flex items-end justify-between gap-4">
        <span className="flex flex-col">
          <span className="text-7xl leading-none font-semibold tracking-tighter text-buyer tabular-nums md:text-8xl">
            {formatCount(breakdown.couldBuy)}
          </span>
          <span className="mt-2 text-base font-medium">could buy</span>
        </span>
        <span className="flex flex-col items-end gap-1 pb-1 text-right text-sm text-muted-foreground">
          <span>
            <b className="font-semibold text-foreground tabular-nums">
              {formatCompact(post.viewCount)}
            </b>{' '}
            views
          </span>
          <span>
            <b className="font-semibold text-foreground tabular-nums">
              {formatCount(counts.engaged)}
            </b>{' '}
            engaged
          </span>
        </span>
      </div>
      <Crowd breakdown={breakdown} columns={20} />
      <ul className="hidden flex-col gap-1.5 md:flex">
        {summary.previews.slice(0, 2).map((preview, index) => (
          <BlurredBuyerRow key={preview.said} preview={preview} index={index} isOnDark />
        ))}
      </ul>
      <span className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{describeReadAge(summary.judgedAt, now)} on Lurka</span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          See the answer
          <ArrowRightIcon
            className="size-3.5 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
};

/** Before anyone has checked a post here: an empty crowd, waiting for the first answer. */
const FirstAnswerCard = () => (
  <div className="dark flex min-w-0 flex-col gap-5 rounded-3xl bg-background p-5 text-foreground shadow-lg ring-1 ring-edge md:p-7 dark:bg-card">
    <div className="flex items-end justify-between gap-4">
      <span className="flex flex-col">
        <span
          className="text-7xl leading-none font-semibold tracking-tighter text-muted-foreground md:text-8xl"
          aria-hidden="true"
        >
          ?
        </span>
        <span className="mt-2 text-base font-medium">could buy</span>
      </span>
      <span className="max-w-44 pb-1 text-right text-sm text-muted-foreground">
        Your number goes here.
      </span>
    </div>
    <div
      aria-hidden="true"
      className="grid gap-1"
      style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
    >
      {Array.from({ length: publicConfig.crowdSize }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a dot has no identity beyond its place
          key={index}
          className="aspect-square rounded-full ring-1 ring-muted-foreground/40 ring-inset"
        />
      ))}
    </div>
    <p className="text-sm leading-relaxed text-muted-foreground">
      No post has been checked here yet. Paste yours: it becomes the first answer, and the top of
      this week’s leaderboard.
    </p>
  </div>
);

const RecentReads = ({ summaries, now }: { summaries: PostSummary[]; now: number }) => (
  <section
    aria-labelledby="recent-heading"
    className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-16 md:px-8"
  >
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div className="flex flex-col gap-3">
        <SectionTag icon={HistoryIcon}>Recent</SectionTag>
        <h2
          id="recent-heading"
          className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          Checked recently
        </h2>
      </div>
      <Link
        href={leaderboardPath}
        className="inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
      >
        This week’s leaderboard
        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {summaries.map((summary) => (
        <li key={summary.post.postID}>
          <RecentRead summary={summary} now={now} />
        </li>
      ))}
    </ul>
  </section>
);

const RecentRead = ({ summary, now }: { summary: PostSummary; now: number }) => {
  const { post, breakdown, counts } = summary;
  return (
    <Link
      href={buildResultPath(post.postID)}
      className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
    >
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="sm"
          isInk
        />
        <b className="truncate font-semibold text-foreground">@{post.authorHandle}</b>
        <span className="ml-auto shrink-0">{describeReadAge(summary.judgedAt, now)}</span>
      </span>
      <span className="line-clamp-2 text-sm leading-relaxed text-secondary-foreground">
        {post.text}
      </span>
      <span className="mt-auto flex items-baseline gap-1.5">
        <b className="text-2xl font-semibold tracking-tight text-buyer-text tabular-nums">
          {formatCount(breakdown.couldBuy)}
        </b>
        <span className="text-sm">could buy</span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          of {formatCount(counts.engaged)} engaged
        </span>
      </span>
    </Link>
  );
};

/** Step 1: the three public kinds of engagement, each with a few faces and a count. */
const engagementKinds = [
  { icon: MessageCircleIcon, label: 'Replies', count: 184, seeds: ['a', 'b', 'c'] },
  { icon: Repeat2Icon, label: 'Reposts', count: 1920, seeds: ['d', 'e', 'f'] },
  { icon: QuoteIcon, label: 'Quotes', count: 96, seeds: ['g', 'h', 'i'] }
];

/** Step 2: people as TypeSafe sorts them, by role, with the verdict each one gets. */
const sortedPeople = [
  { seed: 'j', role: 'Head of Growth', verdict: 'Could buy', isBuyer: true, isSetAside: false },
  { seed: 'k', role: 'Engineer', verdict: 'Not a buyer', isBuyer: false, isSetAside: false },
  { seed: 'l', role: 'Paid promoter', verdict: 'Set aside', isBuyer: false, isSetAside: true }
];

const HowItWorks = () => (
  <section
    id="how"
    aria-labelledby="how-heading"
    className="mx-auto flex max-w-6xl scroll-mt-6 flex-col gap-7 px-4 pt-14 pb-16 md:px-8"
  >
    <div className="flex flex-col gap-3">
      <SectionTag icon={WorkflowIcon}>How it works</SectionTag>
      <h2
        id="how-heading"
        className="max-w-xl text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        From a link to the people who could buy
      </h2>
    </div>
    <ol className="grid w-full gap-8 md:grid-cols-3 md:gap-6">
      <Step
        number={1}
        title="Everyone who did something"
        description="Every reply, repost and quote on the post. Likes are private on X, so they are left out."
      >
        <span className="flex w-full flex-col gap-2.5" aria-hidden="true">
          {engagementKinds.map((kind) => (
            <span key={kind.label} className="flex items-center gap-2.5">
              <kind.icon className="size-4 shrink-0 text-muted-foreground" />
              <span className="w-16 text-sm text-secondary-foreground">{kind.label}</span>
              <span className="flex -space-x-1.5">
                {kind.seeds.map((seed) => (
                  <PersonAvatar
                    key={seed}
                    name=""
                    seed={seed}
                    size="xs"
                    isInk
                    className="ring-2 ring-card"
                  />
                ))}
              </span>
              <span className="ml-auto text-sm font-semibold tabular-nums">
                {formatCount(kind.count)}
              </span>
            </span>
          ))}
          <span className="flex items-center justify-between border-t pt-2.5 text-sm">
            <span className="text-muted-foreground">People who engaged</span>
            <span className="font-semibold tabular-nums">2,200</span>
          </span>
        </span>
      </Step>
      <Step
        number={2}
        title="Sorted one by one"
        description={
          <>
            <TypeSafeName /> reads each profile for role and fit with what you sell. Paid promoters
            and bots are set aside.
          </>
        }
      >
        <span className="flex w-full flex-col gap-2" aria-hidden="true">
          {sortedPeople.map((person) => (
            <span
              key={person.seed}
              className="flex items-center gap-2.5 rounded-lg border bg-background px-2.5 py-2"
            >
              <PersonAvatar name="" seed={person.seed} size="xs" isInk={person.isBuyer === false} />
              <span
                className={
                  person.isSetAside === true
                    ? 'text-sm text-muted-foreground line-through'
                    : 'text-sm font-medium'
                }
              >
                {person.role}
              </span>
              <span
                className={
                  person.isBuyer === true
                    ? 'ml-auto rounded-full bg-buyer-subtle px-2 py-0.5 text-xs font-semibold text-buyer-text'
                    : 'ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'
                }
              >
                {person.verdict}
              </span>
            </span>
          ))}
        </span>
      </Step>
      <Step
        number={3}
        title="Then you see who they are"
        description="The public answer shows counts. Sign in with Cargo, free, to see the names and how to reach each one."
      >
        <span className="flex w-full flex-col gap-2" aria-hidden="true">
          <span className="flex items-center gap-2.5 rounded-lg border border-buyer bg-buyer-subtle px-2.5 py-2">
            <PersonAvatar name="" seed="m" size="xs" />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">VP Sales</span>
              <span className="text-xs text-muted-foreground">Replied: “we need this”</span>
            </span>
            <span className="ml-auto flex gap-1.5 text-buyer-text">
              <MailIcon className="size-3.5" />
              <PhoneIcon className="size-3.5" />
              <XLogo className="size-3.5" />
            </span>
          </span>
          {[0, 1].map((row) => (
            <span
              key={row}
              className="flex items-center gap-2.5 rounded-lg border bg-background px-2.5 py-2"
            >
              <span className="size-5 shrink-0 rounded-full bg-foreground/30 blur-xs" />
              <span className="h-2 w-24 rounded-full bg-foreground/25 blur-xs" />
              <LockIcon className="ml-auto size-3.5 text-muted-foreground" />
            </span>
          ))}
        </span>
      </Step>
    </ol>
  </section>
);

type StepProps = {
  number: number;
  title: string;
  description: ReactNode;
  children: ReactNode;
};

const Step = ({ number, title, description, children }: StepProps) => (
  <li className="flex flex-col gap-3">
    <div className="flex h-48 items-center rounded-2xl border bg-card p-4 md:p-5">{children}</div>
    <span className="flex items-baseline gap-2">
      <span className="text-sm font-semibold text-muted-foreground tabular-nums">{number}</span>
      <b className="text-base font-semibold">{title}</b>
    </span>
    <span className="text-sm leading-relaxed text-pretty text-muted-foreground">{description}</span>
  </li>
);

const trust = [
  {
    icon: EyeOffIcon,
    title: 'Read only',
    text: 'Public replies, reposts and quotes on the post you paste.'
  },
  {
    icon: LockIcon,
    title: 'Names only after you sign in',
    text: 'Kept in your own Cargo workspace.'
  },
  {
    icon: MessageSquareOffIcon,
    title: 'You decide who to reach',
    text: 'You reply yourself on X. Nothing is ever sent for you.'
  }
];

const PrivacyPanel = () => (
  <section className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
    <div className="grid gap-8 rounded-3xl border bg-card p-6 md:grid-cols-2 md:gap-12 md:p-10">
      <div className="flex flex-col gap-3">
        <SectionTag icon={ShieldCheckIcon}>Privacy</SectionTag>
        <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          Nobody hears from you
        </h2>
        <p className="max-w-md text-base leading-relaxed text-pretty text-secondary-foreground">
          Lurka never posts, likes or sends a message, and the public answer shows counts, never
          names.
        </p>
      </div>
      <ul className="flex flex-col divide-y">
        {trust.map((item) => (
          <li key={item.title} className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
            <item.icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <b className="text-sm font-semibold">{item.title}</b>
              <span className="text-sm text-muted-foreground">{item.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const questions = [
  {
    question: 'Do I need an account?',
    answer:
      'No, the answer is free and public. You sign in with Cargo only to see who the people are.'
  },
  {
    question: 'Why not likes?',
    answer:
      'X made likes private in 2024. Replies, reposts and quotes are public and carry more intent anyway.'
  },
  {
    question: 'Who decides who could buy?',
    answer:
      'TypeSafe reads each profile against who you sell to, guessed from your own profile. You can change it.'
  },
  {
    question: 'Does it post or message anyone?',
    answer: 'Never. It reads public engagement and shows it to you. You reply yourself.'
  },
  {
    question: 'Why is a post on the leaderboard?',
    answer:
      'Every post checked on Lurka this week is ranked by the people who could buy. It shows the post and the counts, never anyone who engaged.'
  }
];

/**
 * The FAQ as Olna draws it, in this page's own column: a pill and the title on the left, the
 * questions on the right, all closed.
 */
const Questions = () => (
  <section
    id="faq"
    aria-labelledby="faq-heading"
    className="mx-auto grid max-w-6xl scroll-mt-6 items-start gap-8 px-4 pt-8 pb-20 md:grid-cols-5 md:gap-12 md:px-8"
  >
    <div className="flex flex-col gap-4 md:sticky md:top-24 md:col-span-2">
      <SectionTag icon={CircleHelpIcon}>FAQ</SectionTag>
      <h2
        id="faq-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        What people ask first
      </h2>
    </div>
    <Accordion type="single" collapsible className="w-full md:col-span-3">
      {questions.map((entry) => (
        <AccordionItem key={entry.question} value={entry.question}>
          <AccordionTrigger className="py-5 text-base font-semibold">
            {entry.question}
          </AccordionTrigger>
          <AccordionContent className="text-base leading-relaxed text-pretty text-muted-foreground">
            {entry.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);
