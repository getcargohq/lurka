import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { APP_POSTS_PATH, CARGO_SITE_URL, HOME_PATH, LEADERBOARD_PATH } from '@/lib/routes';
import { PAGE_COLUMN } from '@/lib/styles';
import { LurkaMark } from '@/product/Brand';
import { ThemeToggle } from '@/product/ThemeToggle';
import type { FrameAccount } from '@/types';
import { GitHubLink } from './GitHubLink';
import { StickyHeader } from './StickyHeader';

type SiteHeaderProps = {
  account: FrameAccount;
};

const NAVIGATION = [
  { href: '/#how', label: 'How it works' },
  { href: LEADERBOARD_PATH, label: 'Leaderboard' },
  { href: '/#faq', label: 'FAQ' }
];

/** The public site's header, in the page column and pinned to the top: Lurka, the links, GitHub, sign-in. */
export const SiteHeader = ({ account }: SiteHeaderProps) => (
  <StickyHeader>
    <header className={`${PAGE_COLUMN} flex h-16 items-center gap-5`}>
      <div className="flex items-center gap-3">
        <Link
          href={HOME_PATH}
          className="flex items-center gap-2 rounded-md text-base font-semibold tracking-tight md:text-lg"
        >
          <LurkaMark size="sm" />
          Lurka
        </Link>
        <PoweredByCargo
          href={CARGO_SITE_URL}
          variant="plain"
          className="hidden border-l pl-3 text-xs md:inline-flex"
        />
      </div>
      <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
        {NAVIGATION.map((entry) => (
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
        <GitHubLink />
        <ThemeToggle />
        {account.isSignedIn === true ? (
          <Button asChild variant="outline" size="sm">
            <Link href={APP_POSTS_PATH}>Open Lurka</Link>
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
