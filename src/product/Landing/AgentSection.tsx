import { TerminalIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { CopyButton } from '@/product/CopyButton';
import { TiltCard } from '@/product/TiltCard';
import { SectionTag } from './SectionTag';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

const agents = ['Claude Code', 'Cursor', 'Codex'];

/** A made-up session: roles and companies only, never anyone's name. */
const sampleBuyers = [
  {
    role: 'RevOps lead',
    company: 'Northwind',
    said: 'Replied “does it sync with our CRM?”',
    warmth: 82
  },
  {
    role: 'Head of Sales',
    company: 'Acme Labs',
    said: 'Quoted “we need this for our SDRs”',
    warmth: 74
  },
  { role: 'Growth lead', company: 'Brightline', said: 'Reposted it', warmth: 41 }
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
        className="dark overflow-hidden rounded-3xl bg-background text-sm text-foreground shadow-lg ring-1 ring-edge dark:bg-card"
        aria-label="A sample conversation: you ask your agent, it shows the cost, you say yes, it lists who could buy"
        role="img"
      >
        <div className="flex items-center gap-1.5 border-b px-5 py-3">
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="size-2.5 rounded-full bg-foreground/20" />
          <span className="ml-2 text-xs text-muted-foreground">Claude Code, Cursor or Codex</span>
        </div>
        <ol className="flex flex-col gap-4 p-5 md:p-6">
          <Turn speaker="You">
            <span className="w-fit rounded-2xl rounded-tl-sm bg-foreground/10 px-3.5 py-2">
              {agentPrompt}
            </span>
          </Turn>
          <Turn speaker="Agent">
            <span className="text-secondary-foreground">
              Runs{' '}
              <span className="rounded-md bg-foreground/10 px-1.5 py-0.5 font-mono text-xs text-foreground">
                npx lurka check
              </span>{' '}
              on your post: 121 people engaged. Sorting them costs about 2.7 credits. Go on?
            </span>
          </Turn>
          <Turn speaker="You">
            <span className="w-fit rounded-2xl rounded-tl-sm bg-foreground/10 px-3.5 py-2">
              Yes
            </span>
          </Turn>
          <Turn speaker="Agent">
            <span className="text-lg font-semibold">
              <span className="text-buyer">29 could buy</span>, of 121 who engaged. The warmest:
            </span>
            <span className="flex flex-col gap-1.5">
              {sampleBuyers.map((buyer) => (
                <span
                  key={buyer.role}
                  className="flex items-center gap-3 rounded-xl border px-3 py-2"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">
                      {buyer.role}{' '}
                      <span className="font-normal text-muted-foreground">at {buyer.company}</span>
                    </span>
                    <span className="truncate text-xs text-secondary-foreground">{buyer.said}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-buyer/15 px-2 py-0.5 text-xs font-semibold text-buyer tabular-nums">
                    {buyer.warmth}
                  </span>
                </span>
              ))}
            </span>
            <span className="text-xs text-muted-foreground">
              26 more in a CSV. Next: draft a reply to the 3 warmest, or find their work emails.
            </span>
          </Turn>
        </ol>
      </div>
    </TiltCard>
  </section>
);

/** One message of the sample conversation: who speaks, then what they said. */
const Turn = ({ speaker, children }: { speaker: 'You' | 'Agent'; children: ReactNode }) => (
  <li className="flex gap-3">
    <span
      className={
        speaker === 'You'
          ? 'w-12 shrink-0 pt-2 text-xs font-medium text-muted-foreground'
          : 'w-12 shrink-0 pt-0.5 text-xs font-medium text-buyer'
      }
    >
      {speaker}
    </span>
    <span className="flex min-w-0 flex-1 flex-col gap-2.5">{children}</span>
  </li>
);
