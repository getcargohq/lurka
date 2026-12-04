import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import type { ReactNode } from 'react';
import { PixelFace } from '@/product/PixelFace';
import { Window } from '@/product/Window';
import type { BuyerPreview } from '@/types';

type SaidListProps = {
  children: ReactNode;
  /** Under the rows: how many more sit behind sign-in, or why the rows are not there yet. */
  footer: ReactNode;
  /** The last rows fade out, into the footer that says how many more there are. */
  isFaded?: boolean;
};

/** What the buyers said, paraphrased and never named, as rows in a window. */
export const SaidList = ({ children, footer, isFaded = false }: SaidListProps) => (
  <Window label="What they said" headingLevel={2} bodyClassName="p-0">
    <ul className={isFaded === true ? 'mask-b-from-70%' : undefined}>{children}</ul>
    {footer}
  </Window>
);

/** The footer line's look, for a link or for plain words. */
export const SAID_FOOTER =
  'flex items-center justify-center gap-2 border-t border-window-edge bg-window-surface px-3 py-3 font-sans text-sm font-medium';

const ROW = 'flex items-start gap-3 border-b border-foreground/15 px-3 py-3 last:border-b-0';
const KIND_LABELS = {
  reply: 'replied',
  quote: 'quoted',
  repost: 'reposted',
  reaction: 'reacted',
  comment: 'commented'
} as const;

/** One buyer: a made-up face, their role, how they engaged and a paraphrase of what they said. */
export const SaidRow = ({ preview, seed }: { preview: BuyerPreview; seed: number }) => (
  <li className={ROW}>
    <PixelFace seed={seed} className="mt-0.5 size-8 shrink-0" isBuyer />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-muted-foreground">
          <span className="sr-only">Name hidden, </span>
          {preview.role}
        </span>
        <span className="shrink-0 text-muted-foreground">{KIND_LABELS[preview.kind]}</span>
      </span>
      <span className="font-sans text-sm leading-snug text-foreground">{preview.said}</span>
    </span>
  </li>
);

/** A row waiting for its paraphrase while the post is read, as tall as a read one. */
const SaidPlaceholder = () => (
  <li className={ROW} aria-hidden="true">
    <span className="mt-0.5 size-8 shrink-0 rounded-full border border-dashed border-foreground/40" />
    <span className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
      <Skeleton className="h-3 w-28 rounded-none" />
      <Skeleton className="h-4 w-full rounded-none" />
    </span>
  </li>
);

/** Three rows waiting, for a read that is running, waiting or stopped. */
export const SaidPlaceholders = () => (
  <>
    <SaidPlaceholder />
    <SaidPlaceholder />
    <SaidPlaceholder />
  </>
);
