import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { appPostsPath, cargoDocsURL, cargoSiteURL, homePath, leaderboardPath } from '@/lib/routes';
import { LurkaMark } from '@/product/Brand';
import { ThemeToggle } from '@/product/ThemeToggle';
import type { FrameAccount } from '@/types';

type PublicFrameProps = {
  account: FrameAccount;
  children: ReactNode;
  /** The answer pages carry a line about likes instead of the full footer. */
  footer?: 'full' | 'note';
};

const navigation = [
  { href: '/#how', label: 'How it works' },
  { href: leaderboardPath, label: 'Leaderboard' },
  { href: '/#faq', label: 'FAQ' }
];

const footerColumns = [
  {
    title: 'Product',
    links: [
      { href: '/#how', label: 'How it works' },
      { href: leaderboardPath, label: 'Leaderboard' },
      { href: '/#faq', label: 'FAQ' },
      { href: '/llms.txt', label: 'For agents' }
    ]
  },
  {
    title: 'Cargo',
    links: [
      { href: cargoSiteURL, label: 'getcargo.ai' },
      { href: cargoDocsURL, label: 'Docs' }
    ]
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' }
    ]
  }
];

/** Every public page: the header, the page, and the footer. */
export const PublicFrame = ({ account, children, footer = 'full' }: PublicFrameProps) => (
  <div className="flex min-h-svh flex-col bg-background text-foreground">
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center gap-5 px-4.5 md:px-8">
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
    <main id="main" className="flex-1">
      {children}
    </main>
    {footer === 'full' ? (
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4.5 pt-12 pb-10 md:px-8">
          <div className="grid gap-10 md:grid-cols-5">
            <div className="flex flex-col gap-3 md:col-span-2">
              <span className="flex items-center gap-3">
                <Link
                  href={homePath}
                  className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight"
                >
                  <LurkaMark size="sm" />
                  Lurka
                </Link>
                <PoweredByCargo
                  href={cargoSiteURL}
                  variant="plain"
                  className="border-l pl-3 text-xs"
                />
              </span>
              <p className="text-sm text-muted-foreground">
                Find buyers engaged with your X posts.
              </p>
            </div>
            {footerColumns.map((column) => (
              <div key={column.title} className="flex flex-col gap-3">
                <span className="text-xs font-semibold tracking-widest uppercase">
                  {column.title}
                </span>
                <ul className="flex flex-col gap-2.5">
                  {column.links.map((entry) => (
                    <li key={entry.href}>
                      <a
                        href={entry.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {entry.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="border-t pt-6 text-xs text-muted-foreground">
            © 2026 Cargo. Lurka is a Cargo product, under Cargo's privacy policy and terms.
          </p>
        </div>
      </footer>
    ) : (
      <footer className="flex justify-center px-5 pb-6 text-xs text-muted-foreground">
        Reads public replies, reposts and quotes. Likes are private on X.
      </footer>
    )}
  </div>
);
