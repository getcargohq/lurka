import { CoinsIcon } from 'lucide-react';
import { formatCredits } from '@/lib/format';
import type { Credits } from '@/types';

type CreditsMeterProps = {
  credits: Credits;
};

/** "Plan: 0 of 100 left this period. Bought: 920,221." */
function describeBreakdown(credits: Credits): string {
  // `left` is rounded to hundredths and `planRemaining` is not, so their
  // difference can dip just under zero.
  const bought = `Bought: ${formatCredits(Math.max(credits.left - credits.planRemaining, 0))}.`;
  if (credits.planIncluded === 0) return bought;
  return `Plan: ${formatCredits(credits.planRemaining)} of ${formatCredits(credits.planIncluded)} left this period. ${bought}`;
}

/**
 * What the workspace can still spend, as one number: the plan's credits and
 * the bought ones together. The bar shows the plan's credits for this period,
 * only when the plan is all there is: next to bought credits an empty plan
 * bar reads as an empty workspace.
 */
export const CreditsMeter = ({ credits }: CreditsMeterProps) => {
  const isPlanOnly = credits.planIncluded > 0 && credits.additional === 0;
  const planShare =
    isPlanOnly === true ? Math.min(credits.planRemaining / credits.planIncluded, 1) : 0;

  return (
    <div className="mb-2 flex flex-col gap-2.5 rounded-xl border bg-card p-3 shadow-xs">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Credits</span>
        <a
          href={credits.buyURL}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-foreground hover:underline"
        >
          Upgrade plan
        </a>
      </div>
      {isPlanOnly === true ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full origin-left rounded-full bg-foreground"
            style={{ transform: `scaleX(${planShare})` }}
          />
        </div>
      ) : null}
      <p
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
        title={describeBreakdown(credits)}
      >
        <CoinsIcon className="size-3.5 shrink-0" />
        <span>
          <span className="font-medium tabular-nums text-foreground">
            {formatCredits(credits.left)}
          </span>{' '}
          credits left
        </span>
      </p>
    </div>
  );
};
