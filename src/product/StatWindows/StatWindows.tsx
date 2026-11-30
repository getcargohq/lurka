import { cn } from '@cargo-ai/ui/lib/utils';
import { SortedByJev } from '@/product/Brand';
import { Window } from '@/product/Window';
import type { Stat } from '@/types';

type StatWindowsProps = {
  stats: Stat[];
};

/** A row of figures, one small window each, the same height, then who sorted them. */
export const StatWindows = ({ stats }: StatWindowsProps) => (
  <section className="flex flex-col gap-2" aria-label="Figures">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {stats.map((stat) => (
        <Window
          key={stat.label}
          label={stat.label}
          tone={stat.isBuyer === true ? 'buyer' : 'ink'}
          className="h-full"
          bodyClassName="px-3 py-2.5"
        >
          <p
            className={cn(
              'font-sans text-2xl leading-tight font-semibold tracking-tight tabular-nums',
              stat.isBuyer === true ? 'text-buyer-text' : null
            )}
          >
            {stat.value}
          </p>
        </Window>
      ))}
    </div>
    <SortedByJev className="self-end text-xs" />
  </section>
);
