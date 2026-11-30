import { formatCount } from '@/lib/format';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import type { NotBuyerGroup } from '@/types';

type NotBuyersBreakdownProps = {
  total: number;
  groups: NotBuyerGroup[];
};

/** Everyone who could not buy, by group, each with a bar against the largest. */
export const NotBuyersBreakdown = ({ total, groups }: NotBuyersBreakdownProps) => {
  const largest = Math.max(1, ...groups.map((group) => (group.count === null ? 0 : group.count)));
  return (
    <OutcomeWindow tone="muted" count={total}>
      <dl className="mt-3 flex flex-col gap-1.5">
        {groups.map((group) => (
          <div key={group.label} className="flex items-center gap-2">
            <dt className="min-w-30 shrink-0 text-secondary-foreground">{group.label}</dt>
            <dd className="flex min-w-0 flex-1 items-center gap-2">
              <span className="h-1.5 min-w-4 flex-1 bg-muted-foreground/15" aria-hidden="true">
                <span
                  className="block h-full origin-left bg-muted-foreground/60 transition-transform duration-700 motion-reduce:transition-none"
                  style={{
                    transform: `scaleX(${(group.count === null ? 0 : group.count / largest).toFixed(3)})`
                  }}
                />
              </span>
              <span className="w-12 shrink-0 text-right font-semibold tabular-nums">
                {group.count === null ? '…' : formatCount(group.count)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </OutcomeWindow>
  );
};
