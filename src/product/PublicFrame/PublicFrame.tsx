import { SiteFooter } from '@cargo-ai/ui/blocks/site-footer';
import { SiteHeader } from '@cargo-ai/ui/blocks/site-header';
import { Page } from '@cargo-ai/ui/layout/page';
import { Button } from '@cargo-ai/ui/primitives/button';
import type { ReactNode } from 'react';
import { Logo } from '@/product/Logo';

type PublicFrameProps = {
  signInHref: string;
  children: ReactNode;
};

const links = [
  { label: 'This week’s launches', href: '/leaderboard' },
  { label: 'Use it from your agent', href: '/#agent' }
];

/** Every public page past the landing: the site header, one centred column, the footer. */
export const PublicFrame = ({ signInHref, children }: PublicFrameProps) => (
  <Page className="bg-background text-foreground">
    <SiteHeader
      logo={<Logo />}
      links={links}
      actions={
        <Button asChild size="sm" variant="brand">
          <a href={signInHref}>Sign in with Cargo</a>
        </Button>
      }
      mobileActions={
        <Button asChild variant="brand">
          <a href={signInHref}>Sign in with Cargo</a>
        </Button>
      }
    />
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10 sm:py-14">
      {children}
    </main>
    <SiteFooter
      logo={<Logo />}
      columns={[{ title: 'Realreach', links: [{ label: 'Home', href: '/' }, ...links] }]}
      legal="Built on Cargo. MIT licensed."
    />
  </Page>
);
