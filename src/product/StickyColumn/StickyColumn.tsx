'use client';

import { type ReactNode, useEffect, useRef } from 'react';

type StickyColumnProps = {
  children: ReactNode;
};

/** Pixels from the top of the window the column pins at: the header and some room. */
const PINNED_TOP = 96;

/**
 * The answer page's left column on a computer: pinned under the header while the right column
 * scrolls past, so the main action stays in view. It pins only when it fits the window; a column
 * taller than the window scrolls with the page instead of hiding its bottom.
 */
export const StickyColumn = ({ children }: StickyColumnProps) => {
  const columnRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const column = columnRef.current;
    if (column === null) return;
    const mark = () => {
      if (column.offsetHeight + PINNED_TOP + 16 <= window.innerHeight) column.dataset.fits = 'true';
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
      className="min-w-0 md:col-span-6 md:self-start md:data-fits:sticky md:data-fits:top-24"
    >
      {children}
    </div>
  );
};
