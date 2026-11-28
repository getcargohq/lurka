import { cn } from '@cargo-ai/ui/lib/utils';
import { CheckIcon } from 'lucide-react';
import { Fragment } from 'react';

export type OnboardingStep = 'workspace' | 'signals';

const stepOrder: OnboardingStep[] = ['workspace', 'signals'];

const stepLabels: Record<OnboardingStep, string> = {
  workspace: 'Workspace',
  signals: 'Signals'
};

type StepState = 'done' | 'current' | 'next';

/** Done once the person is past it, current while on it, next before. */
function readState(step: OnboardingStep, label: OnboardingStep): StepState {
  if (step === label) return 'current';
  return stepOrder.indexOf(step) > stepOrder.indexOf(label) ? 'done' : 'next';
}

type StepLabelProps = {
  index: number;
  label: string;
  state: StepState;
};

const StepLabel = ({ index, label, state }: StepLabelProps) => (
  <li
    className={cn('flex items-center gap-2', state === 'current' && 'font-medium text-foreground')}
  >
    <span
      className={cn(
        'grid size-5 place-items-center rounded-full border text-xs',
        state === 'current' && 'border-foreground',
        state === 'done' && 'border-foreground bg-foreground text-background'
      )}
    >
      {state === 'done' ? <CheckIcon className="size-3" /> : index}
    </span>
    {label}
  </li>
);

type StepsProps = {
  step: OnboardingStep;
};

export const Steps = ({ step }: StepsProps) => (
  <ol className="flex items-center gap-3 text-xs text-muted-foreground">
    {stepOrder.map((label, index) => (
      <Fragment key={label}>
        {index > 0 ? <li aria-hidden="true" className="h-px w-6 bg-border" /> : null}
        <StepLabel index={index + 1} label={stepLabels[label]} state={readState(step, label)} />
      </Fragment>
    ))}
  </ol>
);
