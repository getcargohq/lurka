import { cn } from '@cargo-ai/ui/lib/utils';
import { formatCount } from '@/lib/format';

type ResultNumbersProps = {
  views: number;
  engaged: number;
  couldBuy: number;
  className?: string;
};

/** Views, people who engaged, could buy: the last one is the answer, so it is the boldest. */
export const ResultNumbers = ({ views, engaged, couldBuy, className }: ResultNumbersProps) => (
  <dl className={cn('grid grid-cols-3 divide-x rounded-2xl border bg-card', className)}>
    <div className="flex flex-col gap-1 p-4 sm:p-5">
      <dt className="text-xs text-muted-foreground">Views</dt>
      <dd className="text-2xl font-semibold tabular-nums tracking-tight">{formatCount(views)}</dd>
    </div>
    <div className="flex flex-col gap-1 p-4 sm:p-5">
      <dt className="text-xs text-muted-foreground">People who engaged</dt>
      <dd className="text-2xl font-semibold tabular-nums tracking-tight">{formatCount(engaged)}</dd>
    </div>
    <div className="flex flex-col gap-1 p-4 sm:p-5">
      <dt className="text-xs font-medium text-foreground">Could buy</dt>
      <dd className="text-4xl font-bold tabular-nums tracking-tight">{formatCount(couldBuy)}</dd>
    </div>
  </dl>
);
