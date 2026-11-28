import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatAge, formatCount, summarizePostText } from '@/lib/format';
import { buildResultPath } from '@/lib/routes';
import type { ReadPost } from '@/types';

const historyLimit = 5;

/** Signed in: the last posts checked, a short list under the input. */
export const CheckHistory = ({ posts, now }: { posts: ReadPost[]; now: number }) => {
  if (posts.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-medium text-muted-foreground">Your checks</h2>
      <div className="divide-y rounded-2xl border bg-card">
        {posts.slice(0, historyLimit).map((entry) => (
          <Link
            key={entry.post.postID}
            href={buildResultPath(entry.post.postID)}
            className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-accent"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate">{summarizePostText(entry.post.text)}</span>
              <span className="block text-xs text-muted-foreground">
                @{entry.post.authorHandle} · {formatCount(entry.peopleCount)} engaged ·{' '}
                <b className="font-semibold text-foreground">
                  {formatCount(entry.buyerCount)} could buy
                </b>
              </span>
            </span>
            <span
              className="shrink-0 text-xs text-muted-foreground tabular-nums"
              suppressHydrationWarning
            >
              {formatAge(entry.judgedAt, now)}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </section>
  );
};
