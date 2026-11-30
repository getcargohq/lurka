'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { type ReactNode, useEffect, useRef } from 'react';

type StickyColumnProps = {
  children: ReactNode;
  className?: string;
};

/** Pixels from the top of the window the column pins at: the header and some room. */
const pinnedTop = 96;

/**
 * The answer page's left column on a computer: pinned under the header while the right column
 * scrolls past, so the main action stays in view. It pins only when it fits the window; a column
 * taller than the window scrolls with the page instead of hiding its bottom.
 */
export const StickyColumn = ({ children, className }: StickyColumnProps) => {
  const columnRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const column = columnRef.current;
    if (column === null) return;
    const mark = () => {
      if (column.offsetHeight + pinnedTop + 16 <= window.innerHeight) column.dataset.fits = 'true';
      else delete column.dataset.fits;
    };
    mark();
    const observer = new ResizeObserver(mark);
    observer.observe(column);
    window.addEventListener('resize', mark);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', mark);
    };
  }, []);
  return (
    <div
      ref={columnRef}
      className={cn(
        'min-w-0 md:col-span-6 md:self-start md:data-fits:sticky md:data-fits:top-24',
        className
      )}
    >
      {children}
    </div>
  );
};
