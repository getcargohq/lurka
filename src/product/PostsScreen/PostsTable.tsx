import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import {
  formatCompact,
  formatCount,
  formatPercent,
  formatShortDate,
  summarizePostText
} from '@/lib/format';
import { buildAppPostPath } from '@/lib/routes';
import type { ReadPost } from '@/types';

const COLUMNS = '64px minmax(0, 1fr) 90px 160px 90px 20px';

/** Every post checked, newest first, with the share of people who could buy. */
export const PostsTable = ({ posts, now }: { posts: ReadPost[]; now: number }) => (
  <section className="overflow-hidden rounded-2xl border bg-card" aria-label="Posts you checked">
    <div
      aria-hidden="true"
      className="hidden h-9.5 items-center gap-5 border-b px-5 text-xs font-medium text-muted-foreground lg:grid"
      style={{ gridTemplateColumns: COLUMNS }}
    >
      <span>Date</span>
      <span>Post</span>
      <span>Views</span>
      <span>Share who could buy</span>
      <span className="text-right">Could buy</span>
      <span />
    </div>
    {posts.length === 0 ? (
      <p className="p-6 text-sm text-muted-foreground">
        No posts yet. Paste a link above: your launch, or a competitor's.
      </p>
    ) : (
      <ul>
        {posts.map((entry) => {
          const share = entry.peopleCount > 0 ? entry.buyerCount / entry.peopleCount : 0;
          return (
            <li key={entry.post.postID} className="border-b last:border-b-0">
              <Link
                href={buildAppPostPath(entry.post.postID)}
                className="flex items-center gap-5 px-5 py-3.5 transition-colors hover:bg-accent/50 lg:grid"
                style={{ gridTemplateColumns: COLUMNS }}
              >
                <span className="w-14 shrink-0 text-sm text-muted-foreground tabular-nums lg:w-auto">
                  {formatShortDate(entry.post.createdAt, now)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {summarizePostText(entry.post.text, 120)}
                </span>
                <span className="hidden text-sm text-secondary-foreground tabular-nums lg:block">
                  {formatCompact(entry.post.viewCount)}
                </span>
                <span className="hidden items-center gap-2 lg:flex">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-buyer-track">
                    <span
                      className="block h-full rounded-full bg-buyer"
                      style={{ width: `${Math.round(share * 100)}%` }}
                    />
                  </span>
                  <span className="w-8 text-right text-xs text-muted-foreground tabular-nums">
                    {formatPercent(share)}
                  </span>
                </span>
                <span className="flex shrink-0 items-baseline justify-end gap-1">
                  <b className="text-base font-semibold text-buyer-text tabular-nums">
                    {formatCount(entry.buyerCount)}
                  </b>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    / {formatCount(entry.peopleCount)}
                  </span>
                  <span className="sr-only">could buy</span>
                </span>
                <ChevronRightIcon
                  className="hidden size-4 text-faint lg:block"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);
