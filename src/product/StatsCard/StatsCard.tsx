import { cn } from '@cargo-ai/ui/lib/utils';
import { SortedByTypeSafe } from '@/product/Brand';

type Stat = {
  label: string;
  value: string;
  /** The one figure about buyers, in pink. */
  isBuyer?: boolean;
};

/** A row of figures on one card, with the TypeSafe credit at its end. */
export const StatsCard = ({ stats }: { stats: Stat[] }) => (
  <section className="flex flex-wrap items-center gap-y-4 rounded-2xl border bg-card py-4.5">
    <dl className="-ml-px flex flex-wrap gap-y-4">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-1 border-l px-6">
          <dt className="text-xs text-muted-foreground">{stat.label}</dt>
          <dd
            className={cn(
              'text-2xl leading-tight font-semibold tracking-tight tabular-nums',
              stat.isBuyer === true ? 'text-buyer-text' : null
            )}
          >
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
    <SortedByTypeSafe className="ml-auto px-5 text-xs" />
  </section>
);
