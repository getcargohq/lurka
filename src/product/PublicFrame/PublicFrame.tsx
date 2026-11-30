import type { ReactNode } from 'react';
import { SiteFooter } from '@/product/SiteFooter';
import { SiteHeader } from '@/product/SiteHeader';
import type { FrameAccount } from '@/types';

type PublicFrameProps = {
  account: FrameAccount;
  children: ReactNode;
  /** The answer pages add a row to check another post above the footer. */
  footer?: 'site' | 'checkAgain';
};

/** Every public page: the header, the page, and the footer. */
export const PublicFrame = ({ account, children, footer = 'site' }: PublicFrameProps) => (
  <div className="flex min-h-svh flex-col bg-background text-foreground">
    <SiteHeader account={account} />
    <main id="main" className="flex-1">
      {children}
    </main>
    <SiteFooter hasCheckAgain={footer === 'checkAgain'} />
  </div>
);
