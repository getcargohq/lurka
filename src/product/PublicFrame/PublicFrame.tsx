import { SiteFooter } from '@cargo-ai/ui/blocks/site-footer';
import { SiteHeader } from '@cargo-ai/ui/blocks/site-header';
import { Page } from '@cargo-ai/ui/layout/page';
import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import type { ReactNode } from 'react';
import { Logo } from '@/product/Logo';

export type FrameAccount =
  | { isSignedIn: false; signInHref: string }
  | { isSignedIn: true; firstName: string; signOutHref: string };

type PublicFrameProps = {
  account: FrameAccount;
  isWide?: boolean;
  children: ReactNode;
};

const links = [
  { label: 'This week’s launches', href: '/leaderboard' },
  { label: 'Use it from your agent', href: '/#agent' }
];

function AccountAction({ account }: { account: FrameAccount }) {
  if (account.isSignedIn === false) {
    return (
      <Button asChild size="sm" variant="brand">
        <a href={account.signInHref}>Sign in with Cargo</a>
      </Button>
    );
  }
  return (
    <span className="flex items-center gap-3 text-sm">
      <span className="text-muted-foreground">
        {account.firstName !== '' ? account.firstName : 'Signed in'}
      </span>
      <Button asChild size="sm" variant="ghost">
        <a href={account.signOutHref}>Sign out</a>
      </Button>
    </span>
  );
}

/** Every page: the site header, one centred column, the footer. There is no app shell. */
export const PublicFrame = ({ account, isWide, children }: PublicFrameProps) => (
  <Page className="bg-background text-foreground">
    <SiteHeader
      logo={<Logo />}
      links={links}
      actions={<AccountAction account={account} />}
      mobileActions={<AccountAction account={account} />}
    />
    <main
      className={cn(
        'mx-auto flex w-full flex-col gap-5 px-4 py-10 sm:py-14',
        isWide === true ? 'max-w-4xl' : 'max-w-2xl'
      )}
    >
      {children}
    </main>
    <SiteFooter
      logo={<Logo />}
      columns={[{ title: 'Realreach', links: [{ label: 'Paste a post', href: '/' }, ...links] }]}
      legal="Built on Cargo. MIT licensed."
    />
  </Page>
);
