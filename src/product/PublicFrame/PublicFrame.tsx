import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { appPostsPath, homePath, leaderboardPath } from '@/lib/routes';
import { RealreachMark } from '@/product/Brand';
import { ThemeButton } from '@/product/ThemeButton';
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

/** Every public page: the header, the page, and the footer. */
export const PublicFrame = ({ account, children, footer = 'full' }: PublicFrameProps) => (
  <div className="flex min-h-svh flex-col bg-background text-foreground">
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center gap-5 px-4.5 md:px-8">
      <div className="flex items-center gap-3">
        <Link
          href={homePath}
          className="flex items-center gap-2 rounded-md text-base font-semibold tracking-tight md:text-lg"
        >
          <RealreachMark />
          Realreach
        </Link>
        <PoweredByCargo variant="plain" className="hidden border-l pl-3 text-xs md:inline-flex" />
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
        <ThemeButton />
        {account.isSignedIn === true ? (
          <Button asChild variant="outline" size="sm">
            <Link href={appPostsPath}>Open Realreach</Link>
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
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 border-t px-4.5 pt-5 pb-9 text-xs text-muted-foreground md:px-8">
        <span>© 2026 Cargo. Realreach is open source.</span>
        <span className="flex gap-3">
          <a className="hover:text-foreground" href="https://github.com/getcargohq/realreach">
            GitHub
          </a>
          <a className="hover:text-foreground" href="/llms.txt">
            Docs
          </a>
          <a className="hover:text-foreground" href="https://getcargo.io">
            getcargo.io
          </a>
        </span>
      </footer>
    ) : (
      <footer className="flex justify-center px-5 pb-6 text-xs text-muted-foreground">
        Reads public replies, reposts and quotes. Likes are private on X.
      </footer>
    )}
  </div>
);
