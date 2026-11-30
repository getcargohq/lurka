'use client';

import { type ReactNode, useEffect, useRef } from 'react';

type StickyHeaderProps = {
  children: ReactNode;
};

/**
 * The public header's bar, pinned to the top over everything on the page. Once the page scrolls
 * it turns frosted (the page colour, mostly opaque, blurred behind) with a hairline under it.
 */
export const StickyHeader = ({ children }: StickyHeaderProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mark = () => {
      const bar = barRef.current;
      if (bar === null) return;
      if (window.scrollY > 8) bar.dataset.scrolled = 'true';
      else delete bar.dataset.scrolled;
    };
    mark();
    window.addEventListener('scroll', mark, { passive: true });
    return () => window.removeEventListener('scroll', mark);
  }, []);
  return (
    <div
      ref={barRef}
      className="sticky top-0 z-40 border-b border-transparent transition-colors data-scrolled:border-border data-scrolled:bg-background/90 data-scrolled:backdrop-blur-md data-scrolled:backdrop-saturate-150"
    >
      {children}
    </div>
  );
};
