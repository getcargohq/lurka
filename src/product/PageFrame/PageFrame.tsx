import { SidebarTrigger } from '@cargo-ai/ui/primitives/sidebar';
import { ArrowLeftIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PaneBar } from './PaneBar';

type PageFrameProps = {
  children: ReactNode;
  /** The page's name in the phone header. */
  section: string;
  title?: string;
  /** Shown faint after the title: how many there are. */
  count?: number;
  description?: ReactNode;
  /** Beside the title, or on the back link's line on a page without one. */
  actions?: ReactNode;
  /** The list this page was opened from, linked above the content. */
  back?: { href: Route; label: string };
};

/** Every app page: the phone header, then the title, its count and actions, then the page. */
export const PageFrame = ({
  children,
  section,
  title,
  count,
  description,
  actions,
  back
}: PageFrameProps) => (
  <div className="flex min-h-full flex-col">
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3 md:hidden">
      <SidebarTrigger />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{section}</span>
    </header>
    {back !== undefined ? (
      <PaneBar>
        <Link
          href={back.href}
          aria-label={`Back to ${back.label}`}
          className="inline-flex w-fit items-center gap-1 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
        {title === undefined && actions !== undefined ? (
          <div className="flex shrink-0 items-center gap-1">{actions}</div>
        ) : null}
      </PaneBar>
    ) : null}
    <div className={back !== undefined ? 'px-4 pt-4 pb-12 md:px-10' : 'px-4 pt-7 pb-12 md:px-10'}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        {title !== undefined ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-6">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight">
                {title}{' '}
                {count !== undefined ? (
                  <span className="font-medium text-faint tabular-nums">{count}</span>
                ) : null}
              </h1>
              {actions !== undefined ? (
                <div className="flex shrink-0 items-center gap-2">{actions}</div>
              ) : null}
            </div>
            {description !== undefined ? (
              <p className="text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  </div>
);
