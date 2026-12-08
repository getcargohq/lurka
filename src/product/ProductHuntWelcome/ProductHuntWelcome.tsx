'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useState } from 'react';
import { checkIsFromProductHunt } from '@/lib/arrival';
import { PRODUCT_HUNT_URL } from '@/lib/routes';
import { ProductHuntLogo } from '@/product/Brand';

type ProductHuntWelcomeProps = {
  className?: string;
};

/**
 * One line above the home page's paste box. Everyone sees the launch; visitors from Product Hunt
 * get a welcome instead, read after the page loads so the home page stays one cached page.
 */
export const ProductHuntWelcome = ({ className }: ProductHuntWelcomeProps) => {
  const [isFromProductHunt, setIsFromProductHunt] = useState(false);

  useEffect(() => {
    setIsFromProductHunt(checkIsFromProductHunt(window.location.search, document.referrer));
  }, []);

  return (
    <p
      className={cn(
        'flex items-center gap-1.5 border-2 border-window-edge bg-card px-3 py-1.5 text-sm font-medium shadow-window',
        className
      )}
    >
      <ProductHuntLogo />
      {isFromProductHunt === true ? (
        <span>Welcome, Product Hunt. Paste any post to try it, no sign-up.</span>
      ) : (
        <span>
          Lurka is live on Product Hunt today.{' '}
          <a
            href={PRODUCT_HUNT_URL}
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
          >
            See the launch
          </a>
        </span>
      )}
    </p>
  );
};
