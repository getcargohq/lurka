import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode, Ref } from 'react';
import { formatCount } from '@/lib/format';
import { Window } from '@/product/Window';

type OutcomeWindowProps = {
  /** Pink for people who could buy, grey for everyone else. */
  tone: 'buyer' | 'muted';
  count: number;
  /** For a count an animation writes itself. */
  countRef?: Ref<HTMLElement>;
  /** Beside the count, on a computer. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

const labels = { buyer: 'Could buy', muted: 'Not buyers' };
const counts = { buyer: 'text-buyer-text', muted: 'text-muted-foreground' };

/** Where sorted people end up: a window titled for the group, its count, then who is in it. */
export const OutcomeWindow = ({
  tone,
  count,
  countRef,
  aside,
  children,
  className
}: OutcomeWindowProps) => (
  <Window label={labels[tone]} tone={tone} className={cn('h-full', className)}>
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      <b
        ref={countRef}
        className={cn(
          'font-sans text-3xl leading-none font-semibold tracking-tighter tabular-nums',
          counts[tone]
        )}
      >
        {formatCount(count)}
      </b>
      {aside}
    </span>
    {children}
  </Window>
);
