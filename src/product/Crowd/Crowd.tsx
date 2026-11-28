import { cn } from '@cargo-ai/ui/lib/utils';
import { buildCrowd, type CrowdDot } from '@/lib/crowd';
import { formatCount } from '@/lib/format';
import type { Breakdown } from '@/types';

type CrowdProps = {
  breakdown: Breakdown;
  /** Dots per row. */
  columns: number;
  /** From 0 to 1 while the post is read; the rest are outlines. */
  readShare?: number;
  /** The dark panel the public pages share; light sits on a card in the app. */
  tone?: 'dark' | 'light';
  gap?: 'tight' | 'normal' | 'loose';
  className?: string;
};

const dotClasses: Record<'dark' | 'light', Record<CrowdDot, string>> = {
  dark: {
    buyer: 'bg-buyer shadow-buyer-glow',
    person: 'bg-muted-foreground/45',
    setAside: 'bg-muted',
    unread: 'ring-1 ring-inset ring-muted-foreground/40'
  },
  light: {
    buyer: 'bg-buyer',
    person: 'bg-foreground/30',
    setAside: 'bg-foreground/5',
    unread: 'ring-1 ring-inset ring-border'
  }
};

const gaps = { tight: 'gap-0.5', normal: 'gap-1', loose: 'gap-1.5' };

/** Everyone who engaged as a field of dots, the ones who could buy in pink. */
export const Crowd = ({
  breakdown,
  columns,
  readShare = 1,
  tone = 'dark',
  gap = 'normal',
  className
}: CrowdProps) => {
  const people =
    breakdown.couldBuy +
    breakdown.creators +
    breakdown.engineers +
    breakdown.botsAndPromoters +
    breakdown.others;
  return (
    <div
      role="img"
      aria-label={`${formatCount(people)} people engaged, ${formatCount(breakdown.couldBuy)} could buy`}
      className={cn('grid', gaps[gap], className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {buildCrowd(breakdown, readShare).map((dot, index) => (
        <span
          // The dots never reorder: their place is all they are.
          // biome-ignore lint/suspicious/noArrayIndexKey: a dot has no identity beyond its place
          key={index}
          className={cn(
            'aspect-square rounded-full transition-colors duration-500',
            dotClasses[tone][dot]
          )}
        />
      ))}
    </div>
  );
};

/** What the three kinds of dots mean, in words. */
export const CrowdLegend = ({ className }: { className?: string }) => {
  const items = [
    { label: 'Could buy', dot: 'bg-buyer' },
    { label: 'Creators, engineers, others', dot: 'bg-muted-foreground/45' },
    { label: 'Bots and paid promoters', dot: 'bg-muted' }
  ];
  return (
    <ul className={cn('flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted-foreground', className)}>
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1.5">
          <span className={cn('size-2 rounded-full', item.dot)} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
};
