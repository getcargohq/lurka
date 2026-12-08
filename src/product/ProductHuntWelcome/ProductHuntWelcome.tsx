'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useState } from 'react';
import { checkIsFromProductHunt } from '@/lib/arrival';

type ProductHuntWelcomeProps = {
  className?: string;
};

/**
 * One line above the home page's paste box for visitors from Product Hunt. Read after the page
 * loads, so the home page stays the same cached page for everyone.
 */
export const ProductHuntWelcome = ({ className }: ProductHuntWelcomeProps) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(checkIsFromProductHunt(window.location.search, document.referrer));
  }, []);

  if (isVisible === false) return null;
  return (
    <p
      className={cn(
        'border-2 border-window-edge bg-card px-3 py-1.5 text-sm font-medium shadow-window',
        className
      )}
    >
      Welcome, Product Hunt. Paste any post to try it, no sign-up.
    </p>
  );
};
