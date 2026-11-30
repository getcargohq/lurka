import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';

const bars = {
  /** Ink: the default window. */
  ink: 'bg-window-bar text-window-bar-text',
  /** Pink: people who could buy. */
  buyer: 'bg-buyer text-window-on-buyer',
  /** Grey: everyone else. */
  muted: 'bg-muted-foreground/40 text-foreground'
};

const squareBorders = {
  ink: 'border-window-bar-text',
  buyer: 'border-window-on-buyer',
  muted: 'border-foreground'
};

type WindowProps = {
  /** The title bar's text, in the monospace face: a file name, an address, a label. */
  label: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof bars;
  /** The hard shadow: small on a panel, medium on a list, none inside a stage. */
  shadow?: 'sm' | 'md' | 'none';
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** The label is the section's heading, for a window that holds a section of the page. */
  isHeading?: boolean;
};

const shadows = { sm: 'shadow-window', md: 'shadow-window-md', none: undefined };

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
  isHeading = false
}: WindowProps) => (
  <div
    className={cn(
      'border border-window-edge bg-window-surface text-foreground',
      shadows[shadow],
      className
    )}
  >
    <div
      className={cn(
        'flex h-5.5 items-center gap-1.5 px-2 font-mono text-xs tracking-wide',
        bars[tone]
      )}
    >
      {icon}
      {isHeading === true ? (
        <h2 className="min-w-0 truncate font-normal">{label}</h2>
      ) : (
        <span className="min-w-0 truncate">{label}</span>
      )}
      <span className="ml-auto flex shrink-0 gap-1" aria-hidden="true">
        <span className={cn('size-2 border', squareBorders[tone])} />
        <span className={cn('size-2 border', squareBorders[tone])} />
      </span>
    </div>
    <div className={cn('p-3 font-mono text-xs leading-relaxed', bodyClassName)}>{children}</div>
  </div>
);
