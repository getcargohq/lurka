import { AgentLogo } from '@/product/AgentLogo';
import { CopyButton } from '@/product/CopyButton';
import { pageColumn } from '@/product/PageColumn';
import { Window } from '@/product/Window';
import type { AgentName } from '@/types';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

const agents: { name: AgentName; label: string }[] = [
  { name: 'claude', label: 'Claude Code' },
  { name: 'cursor', label: 'Cursor' },
  { name: 'codex', label: 'Codex' },
  { name: 'grok', label: 'Grok Bot' }
];

/**
 * The same check from a coding agent: one line to paste, shown in a window. The agent shows the
 * cost and waits for a yes.
 */
export const AgentSection = () => (
  <section
    id="agents"
    aria-labelledby="agent-heading"
    className={`${pageColumn} grid scroll-mt-20 items-center gap-8 pt-24 md:grid-cols-12 md:gap-14`}
  >
    <div className="flex flex-col gap-4 md:col-span-5">
      <h2
        id="agent-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        Ask your agent who could buy
      </h2>
      <p className="max-w-sm text-base text-pretty text-secondary-foreground md:text-lg">
        One line in your coding agent. It shows the cost and waits for your yes.
      </p>
    </div>
    <Window label="skill.md" className="md:col-span-7" bodyClassName="flex flex-col gap-5 p-5">
      <p className="text-base leading-relaxed">{agentPrompt}</p>
      <ul className="flex flex-wrap items-center gap-x-4.5 gap-y-2 font-sans" aria-label="Works in">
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
      <span className="font-sans">
        <CopyButton text={agentPrompt} label="Copy the prompt" isPrimary />
      </span>
    </Window>
  </section>
);
