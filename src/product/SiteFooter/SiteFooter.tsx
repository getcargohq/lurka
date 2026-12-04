import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import Link from 'next/link';
import { GUIDES } from '@/lib/guides';
import {
  buildGuidePath,
  CARGO_SITE_URL,
  HOME_PATH,
  LEADERBOARD_PATH,
  LURKA_REPO_URL
} from '@/lib/routes';
import { PAGE_COLUMN } from '@/lib/styles';
import { LurkaMark, SortedByJev } from '@/product/Brand';
import { PasteBox } from '@/product/PasteBox';

type SiteFooterProps = {
  /** On an answer page: a row to check another post before the footer itself. */
  hasCheckAgain?: boolean;
};

const LINKS = [
  { href: LEADERBOARD_PATH, label: 'Leaderboard' },
  { href: '/skill.md', label: 'For agents' },
  { href: LURKA_REPO_URL, label: 'GitHub' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' }
];

/**
 * Every public page's foot, in the page column: on an answer page a row to check another post,
 * then one line with Lurka, Cargo and Jev on the left and the links on the right.
 */
export const SiteFooter = ({ hasCheckAgain = false }: SiteFooterProps) => (
  <footer className="mt-16">
    {hasCheckAgain === true ? (
      <div className="border-t">
        <div
          className={`${PAGE_COLUMN} flex flex-col items-start gap-5 py-10 md:flex-row md:items-center md:justify-between md:gap-10`}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-tight">Who could buy from your post?</h2>
            <p className="text-sm text-muted-foreground">
              Reads replies, reposts and quotes on X, reactions and comments on LinkedIn.
            </p>
          </div>
          <PasteBox
            placeholder="Paste a link to your X or LinkedIn post"
            fieldLabel="A link to another post on X or LinkedIn"
            isFramed
            className="md:max-w-md"
          />
        </div>
      </div>
    ) : null}
    <div className="border-t">
      <div
        className={`${PAGE_COLUMN} flex flex-col gap-4 pt-7 pb-8 text-sm text-muted-foreground md:flex-row md:flex-wrap md:items-center md:gap-x-6`}
      >
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={HOME_PATH}
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground"
          >
            <LurkaMark size="sm" />
            Lurka
          </Link>
          <PoweredByCargo href={CARGO_SITE_URL} variant="plain" className="text-xs" />
          <SortedByJev className="text-xs" />
        </span>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 md:ml-auto">
          {LINKS.map((entry) => (
            <a
              key={entry.href}
              href={entry.href}
              {...(entry.href.startsWith('https://') === true
                ? { target: '_blank', rel: 'noreferrer' }
                : {})}
              className="transition-colors hover:text-foreground"
            >
              {entry.label}
            </a>
          ))}
          <span>© 2026 Cargo</span>
        </nav>
        <nav
          aria-label="Guides"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 md:basis-full"
        >
          {GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={buildGuidePath(guide.slug)}
              className="transition-colors hover:text-foreground"
            >
              {guide.linkLabel}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  </footer>
);
