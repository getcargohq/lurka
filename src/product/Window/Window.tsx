import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';

const BARS = {
  /** Ink: the default window. */
  ink: 'bg-window-bar text-window-bar-text',
  /** Pink: people who could buy. */
  buyer: 'bg-buyer text-window-on-buyer',
  /** Grey: everyone else. */
  muted: 'bg-muted-foreground/40 text-foreground'
};

const SQUARE_BORDERS = {
  ink: 'border-window-bar-text',
  buyer: 'border-window-on-buyer',
  muted: 'border-foreground'
};

type WindowProps = {
  /** The title bar's text, in the monospace face: a file name, an address, a label. */
  label: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof BARS;
  /** The hard shadow: small on a panel, medium on a list. */
  shadow?: 'sm' | 'md';
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** The label is the heading of the section the window holds, at this level. */
  headingLevel?: 2 | 3;
};

const SHADOWS = { sm: 'shadow-window', md: 'shadow-window-md' };

/**
 * The window look (TypeSafe's style): a light panel framed in ink, a dark title bar with its
 * label and two small squares, and a hard offset shadow. Decorative frame only: the squares do
 * nothing.
 */
export const Window = ({
  label,
  icon,
  tone = 'ink',
  shadow = 'sm',
  children,
  className,
  bodyClassName,
  headingLevel
}: WindowProps) => (
  <div
    className={cn(
      'border border-window-edge bg-window-surface text-foreground',
      SHADOWS[shadow],
      className
    )}
  >
    <div
      className={cn(
        'flex h-5.5 items-center gap-1.5 px-2 font-mono text-xs tracking-wide',
        BARS[tone]
      )}
    >
      {icon}
      {headingLevel === 2 ? (
        <h2 className="min-w-0 truncate font-normal">{label}</h2>
      ) : headingLevel === 3 ? (
        <h3 className="min-w-0 truncate font-normal">{label}</h3>
      ) : (
        <span className="min-w-0 truncate">{label}</span>
      )}
      <span className="ml-auto flex shrink-0 gap-1" aria-hidden="true">
        <span className={cn('size-2 border', SQUARE_BORDERS[tone])} />
        <span className={cn('size-2 border', SQUARE_BORDERS[tone])} />
      </span>
    </div>
    <div className={cn('p-3 font-mono text-xs leading-relaxed', bodyClassName)}>{children}</div>
  </div>
);
