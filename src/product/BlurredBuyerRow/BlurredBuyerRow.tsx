import { cn } from '@cargo-ai/ui/lib/utils';
import type { BuyerPreview } from '@/types';

const kindLabels = { reply: 'Replied', quote: 'Quoted', repost: 'Reposted' } as const;

const tones = [
  'bg-avatar-1',
  'bg-avatar-2',
  'bg-avatar-3',
  'bg-avatar-7',
  'bg-avatar-4',
  'bg-avatar-5'
];

type BlurredBuyerRowProps = {
  preview: BuyerPreview;
  index: number;
  /** A row on the dark crowd panel, as a card; on a light list it is a divided row. */
  isOnDark?: boolean;
};

/**
 * One buyer on a public page: a generic role and a paraphrase of what they said. The name is
 * never sent: "Hidden name" is blurred in its place.
 */
export const BlurredBuyerRow = ({ preview, index, isOnDark = false }: BlurredBuyerRowProps) => (
  <li
    className={cn(
      'flex items-center gap-3 px-3.5 py-3',
      isOnDark === true ? 'rounded-xl border bg-card' : 'border-b last:border-b-0'
    )}
  >
    <span
      className={cn('size-8 shrink-0 rounded-full blur-xs', tones[index % tones.length])}
      aria-hidden="true"
    />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex items-center gap-2 text-sm">
        <b className="font-semibold blur-xs select-none" aria-hidden="true">
          Hidden name
        </b>
        <span className="sr-only">Name hidden,</span>
        <span className="truncate text-muted-foreground">{preview.role}</span>
      </span>
      <span className="truncate text-sm text-secondary-foreground">{preview.said}</span>
    </span>
    <span className="shrink-0 text-xs text-muted-foreground">{kindLabels[preview.kind]}</span>
  </li>
);
