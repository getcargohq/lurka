import { TerminalIcon } from 'lucide-react';
import { CopyButton } from '@/product/CopyButton';
import { TiltCard } from '@/product/TiltCard';
import { SectionTag } from './SectionTag';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

const agents = ['Claude Code', 'Cursor', 'Codex'];

/** A made-up session: roles and companies only, never anyone's name. */
const sampleBuyers = [
  { role: 'RevOps lead', company: 'Northwind', said: '“does it sync with our CRM?”', warmth: 82 },
  { role: 'Head of Sales', company: 'Acme Labs', said: '“we need this for our SDRs”', warmth: 74 },
  { role: 'Growth', company: 'Brightline', said: 'Reposted', warmth: 41 }
];

/**
 * The same check from Claude Code, Cursor or Codex: one line to paste, and the agent runs it on
 * the user's own account after showing what it costs. The terminal plays that session out.
 */
export const AgentSection = () => (
  <section
    aria-labelledby="agent-heading"
    className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 md:grid-cols-5 md:gap-14 md:px-8"
  >
    <div className="flex min-w-0 flex-col gap-5 md:col-span-2">
      <SectionTag icon={TerminalIcon}>Coding agents</SectionTag>
      <h2
        id="agent-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        Ask your agent <span className="text-buyer-text">who could buy</span>
      </h2>
      <p className="max-w-md text-pretty text-secondary-foreground">
        One line in your coding agent. It shows what sorting costs, waits for your yes, then lists
        the buyers warmest first, with what each one said. It runs on your own Cargo account.
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="Works in">
        {agents.map((agent) => (
          <li
            key={agent}
            className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-secondary-foreground"
          >
            {agent}
          </li>
        ))}
      </ul>
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4">
        <p className="font-mono text-sm leading-relaxed text-pretty">{agentPrompt}</p>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton text={agentPrompt} label="Copy the prompt" isPrimary />
          <span className="text-xs text-muted-foreground">
            or <span className="font-mono text-foreground">npx lurka check &lt;post&gt;</span>
          </span>
        </div>
      </div>
    </div>
    <TiltCard className="min-w-0 md:col-span-3">
      <div
        className="dark overflow-hidden rounded-3xl bg-background font-mono text-xs leading-relaxed text-foreground shadow-lg ring-1 ring-edge md:text-sm dark:bg-card"
        aria-label="A sample session: the agent checks a post, asks before spending, and lists who could buy"
        role="img"
      >
        <div className="flex items-center gap-1.5 border-b px-4 py-3">
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="ml-2 text-muted-foreground">your agent · lurka</span>
        </div>
        <div className="flex flex-col gap-3 p-4 md:p-5">
          <p className="text-muted-foreground">
            <span className="text-foreground">&gt;</span> {agentPrompt}
          </p>
          <p>
            <span className="text-muted-foreground">$</span> npx lurka check
            x.com/you/status/1900000000000000000
          </p>
          <p className="text-secondary-foreground">
            121 people engaged. Sorting them costs about 2.7 credits. Go on?
          </p>
          <p className="text-muted-foreground">
            <span className="text-foreground">&gt;</span> yes
          </p>
          <p className="font-sans text-base font-semibold md:text-lg">
            <span className="text-buyer">29</span> could buy, of 121 who engaged
          </p>
          <div className="overflow-x-auto">
            <div className="grid min-w-96 grid-cols-12 gap-x-3 gap-y-1.5">
              <span className="col-span-3 text-muted-foreground">Role</span>
              <span className="col-span-3 text-muted-foreground">Company</span>
              <span className="col-span-4 text-muted-foreground">Said</span>
              <span className="col-span-2 text-right text-muted-foreground">Warmth</span>
              {sampleBuyers.map((buyer) => (
                <div key={buyer.role} className="col-span-12 grid grid-cols-12 gap-x-3">
                  <span className="col-span-3">{buyer.role}</span>
                  <span className="col-span-3 text-secondary-foreground">{buyer.company}</span>
                  <span className="col-span-4 truncate text-secondary-foreground">
                    {buyer.said}
                  </span>
                  <span className="col-span-2 text-right text-buyer tabular-nums">
                    {buyer.warmth}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-muted-foreground">... 26 more in lurka-1900000000000000000.csv</p>
          <div className="flex flex-col gap-1 border-t pt-3 text-muted-foreground">
            <span>Next, try:</span>
            <span>1. “Draft a reply on X to the 3 warmest, in my voice”</span>
            <span>2. “Find work emails for the 5 warmest”</span>
          </div>
        </div>
      </div>
    </TiltCard>
  </section>
);
