import { CopyButton } from '@/product/CopyButton';

type AgentLineProps = {
  line: string;
};

/** The one line to give an agent, with a copy button. */
export const AgentLine = ({ line }: AgentLineProps) => (
  <div className="flex w-full flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
    <code className="min-w-0 flex-1 font-mono text-sm break-all">{line}</code>
    <CopyButton text={line} label="Copy" isPrimary />
  </div>
);
