import { AgentLogo } from '@/product/AgentLogo';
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
 * The same check from a coding agent, in one centered column: the agents it works in, then a
 * sample session in which the agent runs it after showing what it costs, the prompt copyable.
 */
export const AgentSection = () => (
  <section
    id="agents"
    aria-labelledby="agent-heading"
    className={`${pageColumn} flex scroll-mt-20 flex-col items-center gap-8 pt-24`}
  >
    <div className="flex flex-col items-center gap-4 text-center">
      <h2
        id="agent-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        Ask your agent who could buy
      </h2>
      <p className="max-w-xl text-base text-pretty text-secondary-foreground md:text-lg">
        One line in your coding agent. It shows the cost, waits for your yes, then lists buyers
        warmest first.
      </p>
      <ul
        className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
        aria-label="Works in"
      >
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
    </div>
    <AgentSession prompt={agentPrompt} />
  </section>
);
