import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@cargo-ai/ui/primitives/accordion';
import { CheckIcon, ChevronRightIcon, SearchIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatCount } from '@/lib/format';
import { leaderboardPath } from '@/lib/routes';
import { BlurredBuyerRow } from '@/product/BlurredBuyerRow';
import { SortedByTypeSafe, TypeSafeName } from '@/product/Brand';
import { Crowd, CrowdLegend } from '@/product/Crowd';
import { PersonAvatar } from '@/product/PersonAvatar';
import { PostCard } from '@/product/PostCard';
import { WarmthMeter } from '@/product/WarmthMeter';
import type { PostSummary } from '@/types';
import { PasteBox } from './PasteBox';

type LandingProps = {
  /** Our own launch, the example the page is built around. */
  example: PostSummary;
  /** Posts checked this week, or null when it is not known and the pill hides. */
  weeklyCheckCount: number | null;
  now: number;
};

/** The public home page: our launch's number, the paste box, how it works, and the FAQ. */
export const Landing = ({ example, weeklyCheckCount, now }: LandingProps) => (
  <>
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4.5 pt-2 pb-16 md:grid-cols-2 md:gap-14 md:px-8 md:pt-10 md:pb-18">
      <div className="flex flex-col gap-4 md:gap-5.5">
        {weeklyCheckCount !== null && weeklyCheckCount > 0 ? (
          <LivePill count={weeklyCheckCount} />
        ) : null}
        <h1 className="text-5xl leading-none font-semibold tracking-tighter md:text-6xl">
          <span className="tabular-nums">{formatCount(example.post.viewCount)}</span> views.
          <br />
          <span className="text-buyer-text">
            {formatCount(example.breakdown.couldBuy)} could buy.
          </span>
        </h1>
        <p className="max-w-md text-base leading-relaxed text-secondary-foreground md:text-lg">
          That was our launch on X. Paste yours and see who in the crowd could actually buy from
          you. About a minute, no sign-up.
        </p>
        <PasteBox />
        <ul className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-xs text-muted-foreground md:justify-start">
          <li className="inline-flex items-center gap-1.5">
            <CheckIcon className="size-3.5 text-foreground" aria-hidden="true" />
            Free
          </li>
          <li className="inline-flex items-center gap-1.5">
            <CheckIcon className="size-3.5 text-foreground" aria-hidden="true" />
            No sign-up
          </li>
          <li>
            <SortedByTypeSafe />
          </li>
        </ul>
      </div>
      <HeroVisual example={example} now={now} />
    </section>
    <HowItWorks />
    <PrivacyPanel />
    <Questions />
  </>
);

const LivePill = ({ count }: { count: number }) => (
  <Link
    href={leaderboardPath}
    className="inline-flex h-7.5 w-fit items-center gap-2 rounded-full border bg-card py-0.5 pr-3 pl-0.5 text-xs font-medium"
  >
    <span className="inline-flex h-6.5 items-center gap-1.5 rounded-full bg-buyer-text px-2.5 text-primary-foreground">
      <span className="size-1.5 rounded-full bg-primary-foreground" aria-hidden="true" />
      Live
    </span>
    {formatCount(count)} posts checked this week
    <ChevronRightIcon className="size-3.5 text-faint" aria-hidden="true" />
  </Link>
);

const HeroVisual = ({ example, now }: { example: PostSummary; now: number }) => (
  <div className="flex flex-col">
    <div className="relative z-10 mx-7 -mb-4 hidden md:block">
      <PostCard post={example.post} now={now} isShort isTilted />
    </div>
    <div className="dark flex flex-col gap-4 rounded-3xl bg-background dark:bg-card dark:ring-1 dark:ring-edge px-4 pt-4 pb-4 md:px-5.5 md:pt-9 md:pb-5">
      <div className="flex items-end justify-between">
        <span className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">
            <span className="md:hidden">Engaged</span>
            <span className="hidden md:inline">Everyone who replied, reposted or quoted</span>
          </span>
          <b className="text-2xl leading-none font-semibold tracking-tight tabular-nums md:text-4xl">
            {formatCount(example.counts.people)}
          </b>
        </span>
        <span className="flex flex-col items-end gap-1">
          <span className="text-xs text-muted-foreground">Could buy</span>
          <b className="text-2xl leading-none font-semibold tracking-tight text-buyer tabular-nums md:text-4xl">
            {formatCount(example.breakdown.couldBuy)}
          </b>
        </span>
      </div>
      <Crowd breakdown={example.breakdown} columns={20} />
      <CrowdLegend className="hidden md:flex" />
      <ul className="hidden flex-col gap-1.5 md:flex">
        {example.previews.slice(0, 3).map((preview, index) => (
          <BlurredBuyerRow key={preview.said} preview={preview} index={index} isOnDark />
        ))}
      </ul>
    </div>
  </div>
);

const HowItWorks = () => (
  <section
    id="how"
    className="mx-auto flex max-w-6xl scroll-mt-6 flex-col items-center gap-7 px-4.5 pt-6 pb-16 md:px-8"
  >
    <span className="inline-flex h-6.5 items-center rounded-full border bg-card px-2.5 text-xs font-medium text-muted-foreground">
      How it works
    </span>
    <h2 className="text-center text-3xl font-semibold tracking-tight">
      From a link to the people who could buy
    </h2>
    <ol className="grid w-full gap-3 md:grid-cols-3">
      <Step
        title="Everyone who did something"
        description="Replies, reposts and quotes on the post. Likes are private on X."
      >
        <span className="flex justify-center gap-1.5">
          {['Avery', 'Blake', 'Casey', 'Drew', 'Emery'].map((name) => (
            <PersonAvatar key={name} name="" seed={name} size="md" />
          ))}
        </span>
      </Step>
      <Step
        title="Sorted one by one"
        description={
          <>
            <TypeSafeName /> reads each profile: role, fit with what you sell, and whether they
            promote launches for a living.
          </>
        }
      >
        <span className="flex w-full flex-col gap-2">
          {[
            { label: 'Could buy', count: 74, width: 40, bar: 'bg-buyer' },
            { label: 'Creators', count: 186, width: 100, bar: 'bg-faint' },
            { label: 'Paid promoters', count: 31, width: 18, bar: 'bg-foreground/20' }
          ].map((row) => (
            <span key={row.label} className="flex flex-col gap-1">
              <span className="flex justify-between text-xs">
                <span>{row.label}</span>
                <b className="font-semibold tabular-nums">{row.count}</b>
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                <span
                  className={`block h-full rounded-full ${row.bar}`}
                  style={{ width: `${row.width}%` }}
                />
              </span>
            </span>
          ))}
        </span>
      </Step>
      <Step
        title="Then you see who they are"
        description="One sign-in with Cargo shows who they are, and turns it into a board for every post you check."
      >
        <span className="flex w-full flex-col gap-1.5">
          {[
            { initials: 'Maya L.', warmth: 96 },
            { initials: 'Daniel O.', warmth: 82 }
          ].map((row) => (
            <span
              key={row.initials}
              className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-1.5 text-xs"
            >
              <PersonAvatar name={row.initials} seed={row.initials} size="xs" />
              <b className="font-semibold">{row.initials}</b>
              <span className="ml-auto">
                <WarmthMeter warmth={row.warmth} hasNumber={false} />
              </span>
            </span>
          ))}
        </span>
      </Step>
    </ol>
  </section>
);

type StepProps = {
  title: string;
  description: ReactNode;
  children: ReactNode;
};

const Step = ({ title, description, children }: StepProps) => (
  <li className="flex flex-col gap-3.5 rounded-2xl border bg-card p-5">
    <div className="flex h-28 items-center justify-center rounded-xl bg-background px-4.5">
      {children}
    </div>
    <b className="text-base font-semibold">{title}</b>
    <span className="text-sm leading-relaxed text-muted-foreground">{description}</span>
  </li>
);

const trust = [
  { icon: SearchIcon, title: 'Read only', text: 'Public engagement on the post you paste.' },
  {
    icon: UsersIcon,
    title: 'Names only after you sign in',
    text: 'Kept in your own Cargo workspace.'
  },
  {
    icon: CheckIcon,
    title: 'You decide who to reach',
    text: 'You reply yourself on X. Nothing is ever sent for you.'
  }
];

const PrivacyPanel = () => (
  <section className="mx-auto max-w-6xl px-4.5 pt-2 pb-14 md:px-8">
    <div className="grid items-center gap-8 rounded-3xl bg-buyer-text p-6 text-primary-foreground md:grid-cols-2 md:gap-10 md:p-11">
      <div className="flex flex-col gap-3.5">
        <span className="inline-flex h-6.5 w-fit items-center rounded-full bg-primary-foreground/15 px-2.5 text-xs font-medium">
          The first thing everyone asks
        </span>
        <h2 className="text-3xl font-semibold tracking-tight">Nobody hears from you</h2>
        <p className="text-base leading-relaxed">
          Realreach only reads public replies, reposts and quotes. It never posts, likes or sends a
          message, and the public answer shows counts, never names.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {trust.map((item) => (
          <li
            key={item.title}
            className="flex gap-3 rounded-xl border border-primary-foreground/25 bg-primary-foreground/10 px-4 py-3.5"
          >
            <item.icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <b className="text-sm font-semibold">{item.title}</b>
              <span className="text-sm">{item.text}</span>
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
  }
];

const Questions = () => (
  <section
    id="faq"
    className="mx-auto flex max-w-3xl scroll-mt-6 flex-col items-center gap-5.5 px-4.5 pt-4 pb-16 md:px-8"
  >
    <h2 className="text-3xl font-semibold tracking-tight">What people ask first</h2>
    <Accordion
      type="single"
      collapsible
      defaultValue={questions[0].question}
      className="w-full overflow-hidden rounded-2xl border bg-card px-5"
    >
      {questions.map((entry) => (
        <AccordionItem key={entry.question} value={entry.question}>
          <AccordionTrigger className="text-base">{entry.question}</AccordionTrigger>
          <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
            {entry.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);
