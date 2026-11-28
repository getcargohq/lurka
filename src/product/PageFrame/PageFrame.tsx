import { cn } from '@cargo-ai/ui/lib/utils';
import { SidebarTrigger } from '@cargo-ai/ui/primitives/sidebar';
import { ChevronLeftIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

type PageFrameProps = {
  children: ReactNode;
  section: string;
  heading?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** A column of cards, such as Settings, rather than a wide list. */
  isNarrow?: boolean;
  /** The list this page was opened from, linked above the title. */
  back?: { href: Route; label: string };
};

/** Every product page: the phone header, then the page's title, actions and content. */
export const PageFrame = ({
  children,
  section,
  heading,
  description,
  actions,
  isNarrow,
  back
}: PageFrameProps) => (
  <div className="flex min-h-full flex-col">
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3 md:hidden">
      <SidebarTrigger />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{section}</span>
    </header>
    <div className="px-6 py-8 md:px-10">
      <div
        className={cn(
          'mx-auto flex w-full flex-col gap-6',
          isNarrow === true ? 'max-w-2xl' : 'max-w-6xl'
        )}
      >
        {back !== undefined ? (
          <Link
            href={back.href}
            className="-mb-2 inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
            {back.label}
          </Link>
        ) : null}
        {heading !== undefined || actions !== undefined ? (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {heading !== undefined ? (
                <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
              ) : null}
              {description !== undefined ? (
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  </div>
);
