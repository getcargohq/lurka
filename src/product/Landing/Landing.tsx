import { ScanSearch, UserCheck, UsersRound } from 'lucide-react';
import { type FrameAccount, PublicFrame } from '@/product/PublicFrame';
import type { ReadPost } from '@/types';
import { AgentLine } from './AgentLine';
import { CheckHistory } from './CheckHistory';
import { ExampleStrip } from './ExampleStrip';
import { LandingComposer } from './LandingComposer';

type LandingProps = {
  account: FrameAccount;
  agentLine: string;
  /** Signed in: the posts already checked. Null signed out. */
  history: ReadPost[] | null;
  now: number;
};

const explainers = [
  {
    icon: UsersRound,
    title: 'Everyone who engaged',
    description: 'Reposts, replies and quotes. Likes are private on X, so they are never read.'
  },
  {
    icon: ScanSearch,
    title: 'Judged one by one',
    description:
      'Each person on their profile and what they wrote. Creators, bots and launch promoters are set aside.'
  },
  {
    icon: UserCheck,
    title: 'The few who could buy',
    description: 'Sign in with Cargo to see who they are, why they fit, and their work email.'
  }
];

/** `/`: paste a post, and that is the whole product. */
export const Landing = ({ account, agentLine, history, now }: LandingProps) => (
  <PublicFrame account={account}>
    <section className="flex flex-col gap-4 pt-4">
      <h1 className="text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
        Your post got views. Who could actually buy?
      </h1>
      <p className="text-lg text-muted-foreground text-pretty">
        Paste a post on X. Realreach reads everyone who reposted, replied or quoted it, and tells
        you how many could buy.
      </p>
    </section>
    <LandingComposer />
    {history !== null ? <CheckHistory posts={history} now={now} /> : <ExampleStrip />}
    <section className="grid gap-3 sm:grid-cols-3">
      {explainers.map((explainer) => (
        <div key={explainer.title} className="flex flex-col gap-2 rounded-2xl border bg-card p-5">
          <explainer.icon className="size-5" aria-hidden="true" />
          <b className="text-sm font-semibold">{explainer.title}</b>
          <p className="text-sm text-muted-foreground">{explainer.description}</p>
        </div>
      ))}
    </section>
    <section id="agent" className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-sm font-semibold">Use it from your agent</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The same pipeline runs from any coding agent with the Cargo CLI. Give it this line.
        </p>
      </div>
      <AgentLine line={agentLine} />
    </section>
  </PublicFrame>
);
