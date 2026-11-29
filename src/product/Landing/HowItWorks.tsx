import {
  LockIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  QuoteIcon,
  Repeat2Icon,
  WorkflowIcon
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCount } from '@/lib/format';
import { TypeSafeName, XLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import { SectionTag } from './SectionTag';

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

export const HowItWorks = () => (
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
