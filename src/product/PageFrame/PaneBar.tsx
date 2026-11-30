'use client';

import { type ReactNode, useEffect, useRef } from 'react';

/**
 * An app page's top bar, pinned to the top of the content pane (the app scrolls its pane, not
 * the window) across its full width, on the page's own background with crisp edges. A hairline
 * shows under it once the pane has scrolled.
 */
export const PaneBar = ({ children }: { children: ReactNode }) => {
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    const pane = bar === null ? null : bar.closest('#main');
    if (bar === null || pane === null) return;
    const mark = () => {
      if (pane.scrollTop > 4) bar.dataset.scrolled = 'true';
      else delete bar.dataset.scrolled;
    };
    mark();
    pane.addEventListener('scroll', mark, { passive: true });
    return () => pane.removeEventListener('scroll', mark);
  }, []);
  return (
    <div
      ref={barRef}
      className="sticky top-0 z-40 border-b border-transparent bg-background px-4 transition-colors data-scrolled:border-border md:px-10"
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3">
        {children}
      </div>
    </div>
  );
};
