import { ArrowRightIcon, TrophyIcon } from 'lucide-react';
import Link from 'next/link';
import { formatCount, summarizePostText } from '@/lib/format';
import { buildResultPath, leaderboardPath } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { Leaderboard } from '@/types';
import { SectionTag } from './SectionTag';

/** This week's top three, and a way to the full board: a reason to check before Monday. */
export const BoardTeaser = ({ board }: { board: Leaderboard }) => {
  const shown = board.posts.slice(0, 3);
  const openSpots = Math.max(0, 3 - shown.length);
  return (
    <section aria-labelledby="board-heading" className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-3">
          <SectionTag icon={TrophyIcon}>Leaderboard</SectionTag>
          <h2
            id="board-heading"
            className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
          >
            This week's board
          </h2>
        </div>
        <Link
          href={leaderboardPath}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
        >
          See the full board
          <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-2 max-w-xl text-pretty text-secondary-foreground">
        The posts that reached the most people who could buy. It starts over every Monday.
      </p>
      <ol className="mt-5 overflow-hidden rounded-2xl border bg-card">
        {shown.map((entry) => (
          <li
            key={entry.post.postID}
            className="relative flex items-center gap-3 border-b px-4 py-3.5 last:border-b-0 md:px-5"
          >
            <span
              className={
                entry.rank === 1
                  ? 'w-5 text-sm font-semibold text-buyer-text tabular-nums'
                  : 'w-5 text-sm font-semibold text-muted-foreground tabular-nums'
              }
            >
              {entry.rank}
            </span>
            <PersonAvatar
              name={entry.post.authorName !== '' ? entry.post.authorName : entry.post.authorHandle}
              seed={entry.post.authorHandle}
              picture={entry.post.authorImageURL}
              size="md"
              isInk
            />
            <span className="flex min-w-0 flex-1 flex-col leading-snug">
              <Link
                href={buildResultPath(entry.post.postID)}
                className="truncate rounded-sm text-sm font-semibold after:absolute after:inset-0 hover:underline"
              >
                @{entry.post.authorHandle}
              </Link>
              <span className="truncate text-xs text-muted-foreground">
                {summarizePostText(entry.post.text, 80)}
              </span>
            </span>
            <span className="flex items-baseline gap-1.5">
              <b className="text-lg font-semibold text-buyer-text tabular-nums">
                {formatCount(entry.couldBuy)}
              </b>
              <span className="text-xs text-muted-foreground">could buy</span>
            </span>
          </li>
        ))}
        {Array.from({ length: openSpots }, (_, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: open spots have nothing else to key on
            key={`open-${index}`}
            className="flex items-center gap-3 border-b px-4 py-3.5 text-sm text-muted-foreground last:border-b-0 md:px-5"
          >
            <span className="w-5 font-semibold tabular-nums">{shown.length + index + 1}</span>
            <span
              className="size-8 shrink-0 rounded-full border border-dashed"
              aria-hidden="true"
            />
            Open spot. Paste your post above.
          </li>
        ))}
      </ol>
    </section>
  );
};
