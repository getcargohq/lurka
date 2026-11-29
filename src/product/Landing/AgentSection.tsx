import { InstallCommand } from '@cargo-ai/ui/components/install-command';
import { SparklesIcon, TerminalIcon, UserRoundIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { AgentLogo } from '@/product/AgentLogo';
import { LurkaMark } from '@/product/Brand';
import { CopyButton } from '@/product/CopyButton';
import { TiltCard } from '@/product/TiltCard';
import type { AgentName } from '@/types';
import { SectionTag } from './SectionTag';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

const agents: { name: AgentName; label: string }[] = [
  { name: 'claude', label: 'Claude Code' },
  { name: 'cursor', label: 'Cursor' },
  { name: 'codex', label: 'Codex' },
  { name: 'grok', label: 'Grok Bot' }
];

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
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-2 shadow-sm">
        <div className="flex items-start gap-3 rounded-xl bg-background px-3.5 py-3">
          <SparklesIcon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm leading-relaxed text-pretty">
            Follow <span className="font-semibold">lurka.ai/skill.md</span> to see who could buy
            from my last post on X.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-1.5 pb-1">
          <ul className="flex flex-wrap items-center gap-3" aria-label="Works in">
            {agents.map((agent) => (
              <li
                key={agent.name}
                className="flex items-center gap-1.5 text-xs font-medium text-secondary-foreground"
              >
                <AgentLogo name={agent.name} />
                {agent.label}
              </li>
            ))}
          </ul>
          <CopyButton text={agentPrompt} label="Copy the prompt" isPrimary />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Or run it yourself</span>
        <InstallCommand command="npx lurka check <post link>" />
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
          <span className="ml-2 text-xs text-muted-foreground">
            Claude Code, Cursor, Codex or Grok Bot
          </span>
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
    <span className="flex w-14 shrink-0 flex-col items-center gap-1 pt-0.5">
      {speaker === 'You' ? (
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground/10">
          <UserRoundIcon className="size-4 text-secondary-foreground" aria-hidden="true" />
        </span>
      ) : (
        <LurkaMark size="sm" className="size-7" />
      )}
      <span className="text-xs text-muted-foreground">{speaker}</span>
    </span>
    <span className="flex min-w-0 flex-1 flex-col gap-2.5">{children}</span>
  </li>
);
