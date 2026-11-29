import { TerminalIcon } from 'lucide-react';
import { CopyButton } from '@/product/CopyButton';
import { SectionTag } from './SectionTag';

const agentPrompt = 'Follow lurka.ai/skill.md to see who could buy from my last post on X.';

/**
 * The same check from Claude Code, Cursor or Codex: one line to paste, and the agent runs it on
 * the user's own account after showing what it costs.
 */
export const AgentSection = () => (
  <section aria-labelledby="agent-heading" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
    <div className="grid items-center gap-8 rounded-3xl border bg-card p-6 md:grid-cols-5 md:gap-12 md:p-10">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-2">
        <SectionTag icon={TerminalIcon}>Coding agents</SectionTag>
        <h2
          id="agent-heading"
          className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          Use it in your coding agent
        </h2>
        <p className="max-w-md text-pretty text-secondary-foreground">
          Paste one line into Claude Code, Cursor or Codex. Your agent shows what sorting costs,
          waits for your yes, then lists who could buy, warmest first.
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-background p-5 md:col-span-3">
        <p className="font-mono text-sm leading-relaxed text-pretty">{agentPrompt}</p>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton text={agentPrompt} label="Copy the prompt" isPrimary />
          <span className="text-xs text-muted-foreground">
            Or run it yourself: <span className="font-mono">npx lurka check &lt;post&gt;</span>
          </span>
        </div>
      </div>
    </div>
  </section>
);
