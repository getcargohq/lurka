import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/product/SiteFooter';
import { SiteHeader } from '@/product/SiteHeader';
import type { FrameAccount } from '@/types';

type PublicFrameProps = {
  account: FrameAccount;
  children: ReactNode;
  /** The answer pages add a row to check another post above the footer. */
  footer?: 'site' | 'checkAgain';
  /** The answer page pins its main action to the bottom on a phone: room for it under the footer. */
  hasPhoneBar?: boolean;
};

/** Every public page: the header, the page, and the footer. */
export const PublicFrame = ({
  account,
  children,
  footer = 'site',
  hasPhoneBar = false
}: PublicFrameProps) => (
  <div
    className={cn(
      'flex min-h-svh flex-col bg-background text-foreground',
      hasPhoneBar === true ? 'pb-40 md:pb-0' : null
    )}
  >
    <SiteHeader account={account} />
    <main id="main" className="flex-1">
      {children}
    </main>
    <SiteFooter hasCheckAgain={footer === 'checkAgain'} />
  </div>
);
