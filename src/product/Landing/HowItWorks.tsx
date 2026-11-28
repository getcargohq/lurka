import { ClipboardPaste, ScanSearch, UserCheck } from 'lucide-react';

const steps = [
  {
    icon: ClipboardPaste,
    label: 'Step 1',
    title: 'Paste a post',
    description: 'Any post on X: yours, a competitor’s, a launch you admire.'
  },
  {
    icon: ScanSearch,
    label: 'Step 2',
    title: 'Everyone is read and judged',
    description:
      'Who reposted, replied or quoted it, each judged on their profile and what they wrote. Creators, bots and launch promoters are set aside.'
  },
  {
    icon: UserCheck,
    label: 'You',
    title: 'Talk to the few who could buy',
    description: 'Signed in, see who they are, why they fit, and their work email.'
  }
];

/** Three steps, the last one the user's, drawn heavier as Olna's middle step is. */
export const HowItWorks = () => (
  <div className="grid gap-4 md:grid-cols-3">
    {steps.map((step, index) => (
      <div
        key={step.title}
        className={
          index === steps.length - 1
            ? 'flex h-full flex-col gap-4 rounded-3xl border border-brand-border bg-card p-5 ring-4 ring-brand-subtle'
            : 'flex h-full flex-col gap-4 rounded-3xl border bg-card p-5'
        }
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-subtle text-brand-text">
            <step.icon className="size-5" />
          </span>
          <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {step.label}
          </span>
        </div>
        <b className="text-lg tracking-tight">{step.title}</b>
        <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
      </div>
    ))}
  </div>
);
