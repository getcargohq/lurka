import { AgentLogo } from '@/product/AgentLogo';
import { CopyButton } from '@/product/CopyButton';
import { pageColumn } from '@/product/PageColumn';
import type { AgentName } from '@/types';
import { AgentSession } from './AgentSession';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

const agents: { name: AgentName; label: string }[] = [
  { name: 'claude', label: 'Claude Code' },
  { name: 'cursor', label: 'Cursor' },
  { name: 'codex', label: 'Codex' },
  { name: 'grok', label: 'Grok Bot' }
];

/**
 * The same check from a coding agent: the one line to copy, the agents it works in, and beside it
 * a sample session in which the agent runs it after showing what it costs.
 */
export const AgentSection = () => (
  <section
    id="agents"
    aria-labelledby="agent-heading"
    className={`${pageColumn} grid scroll-mt-20 items-start gap-8 pt-24 md:grid-cols-12 md:gap-12`}
  >
    <div className="flex min-w-0 flex-col gap-5 md:col-span-5">
      <h2
        id="agent-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        Ask your agent who could buy
      </h2>
      <p className="max-w-sm text-base text-pretty text-secondary-foreground md:text-lg">
        One line in your coding agent. It shows the cost, waits for your yes, then lists buyers
        warmest first.
      </p>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Works in">
        {agents.map((agent) => (
          <li
            key={agent.name}
            className="flex items-center gap-1.5 text-sm font-medium text-secondary-foreground"
          >
            <AgentLogo name={agent.name} />
            {agent.label}
          </li>
        ))}
      </ul>
      <span>
        <CopyButton text={agentPrompt} label="Copy the prompt" isPrimary />
      </span>
    </div>
    <AgentSession prompt={agentPrompt} />
  </section>
);
