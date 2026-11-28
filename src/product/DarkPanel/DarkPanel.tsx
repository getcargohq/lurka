import { ThemeIsland } from '@cargo-ai/ui/components/theme-island';
import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';

type DarkPanelProps = {
  className?: string;
  children: ReactNode;
};

/** A panel of the page in the dark theme: the contrast a monochrome page gets, as Olna's. */
export const DarkPanel = ({ className, children }: DarkPanelProps) => (
  <ThemeIsland
    theme="dark"
    className={cn(
      'rounded-3xl border bg-background px-6 py-14 text-foreground sm:px-16 sm:py-20',
      className
    )}
  >
    {children}
  </ThemeIsland>
);
