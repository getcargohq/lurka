import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { appPostsPath, cargoSiteURL, homePath, leaderboardPath } from '@/lib/routes';
import { LurkaMark } from '@/product/Brand';
import { pageColumn } from '@/product/PageColumn';
import { ThemeToggle } from '@/product/ThemeToggle';
import type { FrameAccount } from '@/types';
import { StickyHeader } from './StickyHeader';

type SiteHeaderProps = {
  account: FrameAccount;
};

const navigation = [
  { href: '/#how', label: 'How it works' },
  { href: leaderboardPath, label: 'Leaderboard' },
  { href: '/#faq', label: 'FAQ' }
];

/** The public site's header, in the page column and pinned to the top: Lurka, the links, sign-in. */
export const SiteHeader = ({ account }: SiteHeaderProps) => (
  <StickyHeader>
    <header className={`${pageColumn} flex h-16 items-center gap-5`}>
      <div className="flex items-center gap-3">
        <Link
          href={homePath}
          className="flex items-center gap-2 rounded-md text-base font-semibold tracking-tight md:text-lg"
        >
          <LurkaMark size="sm" />
          Lurka
        </Link>
        <PoweredByCargo
          href={cargoSiteURL}
          variant="plain"
          className="hidden border-l pl-3 text-xs md:inline-flex"
        />
      </div>
      <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
        {navigation.map((entry) => (
          <Link
            key={entry.href}
            href={entry.href}
            className="rounded-md px-2.5 py-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            {entry.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-1.5">
        <ThemeToggle />
        {account.isSignedIn === true ? (
          <Button asChild variant="outline" size="sm">
            <Link href={appPostsPath}>Open Lurka</Link>
          </Button>
        ) : (
          <Button asChild variant="outline" size="sm">
            <a href={account.signInHref}>Sign in</a>
          </Button>
        )}
      </div>
    </header>
  </StickyHeader>
);
