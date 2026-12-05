import Link from 'next/link';
import type { ReactNode } from 'react';
import { describeCheckedAge, formatCompact, formatCount } from '@/lib/format';
import { formatAuthor, formatHandle } from '@/lib/platform';
import { buildResultPath, HOME_PATH } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { PostSummary, RankedPost } from '@/types';

type BoardWindowProps = {
  posts: RankedPost[];
  /** The newest public check, for the line under the board, or null before the first. */
  latest: PostSummary | null;
  now: number;
  /** Places nobody has taken yet, shown as invitations under the posts. */
  openSpots?: number;
  /** Shown in place of the rows when the board has no post yet. */
  empty: ReactNode;
  /** At the right of the bottom line: the link to the whole board, on the home page. */
  more?: ReactNode;
  /** The window's address bar, and what a screen reader calls the list. */
  address?: string;
  listLabel?: string;
};

const COLUMNS = 'flex items-center gap-3 px-3 md:px-4';
const RANK_COLUMN = 'w-7 shrink-0';
const FIGURE_COLUMN = 'hidden w-20 shrink-0 text-right md:block';
const BUYER_COLUMN = 'w-18 shrink-0 text-right md:w-22';

/**
 * This week's board in the window look: posts ranked by the people who could buy, each row
 * opening its answer, then the newest check. The home page shows the top ten, the leaderboard
 * page all of them.
 */
export const BoardWindow = ({
  posts,
  latest,
  now,
  openSpots = 0,
  empty,
  more,
  address = 'lurka.ai/leaderboard',
  listLabel = "This week's posts"
}: BoardWindowProps) => (
  <div className="overflow-hidden border border-window-edge bg-card shadow-window-md">
    <div className="flex h-6 items-center gap-1.5 bg-window-bar px-2.5 font-mono text-xs tracking-wide text-window-bar-text">
      {address}
      <span className="ml-auto flex gap-1" aria-hidden="true">
        <span className="size-2 border border-window-bar-text" />
        <span className="size-2 border border-window-bar-text" />
      </span>
    </div>
    <div
      className={`${COLUMNS} h-8 border-b border-window-edge font-mono text-xs text-muted-foreground`}
      aria-hidden="true"
    >
      <span className={RANK_COLUMN}>#</span>
      <span className="min-w-0 flex-1">Post</span>
      <span className={FIGURE_COLUMN}>Views</span>
      <span className={FIGURE_COLUMN}>Engaged</span>
      <span className={BUYER_COLUMN}>Could buy</span>
    </div>
    {posts.length > 0 ? (
      <ol aria-label={listLabel}>
        {posts.map((entry) => (
          <li key={entry.post.postID} className="border-t border-edge first:border-t-0">
            <Link
              href={buildResultPath(entry.post.postID)}
              className={`${COLUMNS} min-h-14 py-2 transition-colors hover:bg-secondary`}
            >
              <span
                className={`${RANK_COLUMN} font-mono text-sm text-muted-foreground tabular-nums`}
              >
                {entry.rank}
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-3">
                <PersonAvatar
                  name={formatAuthor(
                    entry.post.postID,
                    entry.post.authorHandle,
                    entry.post.authorName
                  )}
                  seed={entry.post.authorHandle}
                  picture={entry.post.authorImageURL}
                  size="md"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-baseline gap-1.5 text-sm whitespace-nowrap">
                    <b className="truncate font-semibold">
                      {entry.post.authorName !== ''
                        ? entry.post.authorName
                        : formatHandle(entry.post.authorHandle)}
                    </b>
                    <span className="truncate text-muted-foreground">
                      {formatHandle(entry.post.authorHandle)}
                    </span>
                  </span>
                  <span className="truncate text-sm text-muted-foreground">{entry.post.text}</span>
                </span>
              </span>
              <span
                className={`${FIGURE_COLUMN} font-mono text-sm text-muted-foreground tabular-nums`}
              >
                {formatCompact(entry.post.viewCount)}
                <span className="sr-only"> views</span>
              </span>
              <span
                className={`${FIGURE_COLUMN} font-mono text-sm text-muted-foreground tabular-nums`}
              >
                {formatCount(entry.engaged)}
                <span className="sr-only"> engaged</span>
              </span>
              <span
                className={`${BUYER_COLUMN} font-mono text-lg font-semibold text-buyer-text tabular-nums`}
              >
                {formatCount(entry.couldBuy)}
                <span className="sr-only"> could buy</span>
              </span>
            </Link>
          </li>
        ))}
        {Array.from(
          { length: posts.length > 0 ? openSpots : 0 },
          (_, index) => posts.length + index + 1
        ).map((rank) => (
          <li key={rank} className={`${COLUMNS} min-h-14 border-t border-edge py-2`}>
            <span className={`${RANK_COLUMN} font-mono text-sm text-faint tabular-nums`}>
              {rank}
            </span>
            <span
              className="size-8 shrink-0 rounded-full border border-dashed border-foreground/25"
              aria-hidden="true"
            />
            <span className="text-sm text-muted-foreground">
              Open spot.{' '}
              <Link
                href={HOME_PATH}
                className="font-medium text-foreground underline underline-offset-4"
              >
                Check your post
              </Link>
            </span>
          </li>
        ))}
      </ol>
    ) : (
      empty
    )}
    <div className="flex min-h-10 items-center gap-3 border-t border-window-edge bg-secondary px-3 font-mono text-xs text-secondary-foreground md:px-4">
      {latest !== null ? (
        <>
          <span className={`${RANK_COLUMN} flex`} aria-hidden="true">
            <span className="size-1.5 rounded-full bg-buyer" />
          </span>
          <span className="min-w-0 flex-1 md:truncate">
            <Link
              href={buildResultPath(latest.post.postID)}
              className="font-semibold text-foreground"
            >
              {formatAuthor(latest.post.postID, latest.post.authorHandle, latest.post.authorName)}
            </Link>{' '}
            {describeCheckedAge(latest.judgedAt, now).toLowerCase()}:{' '}
            <b className="font-semibold text-buyer-text">
              {formatCount(latest.breakdown.couldBuy)}
            </b>{' '}
            could buy
          </span>
        </>
      ) : (
        <span className="flex-1" />
      )}
      {more}
    </div>
  </div>
);
