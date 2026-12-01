import Link from 'next/link';
import { formatCount } from '@/lib/format';
import { LEADERBOARD_PATH } from '@/lib/routes';
import { PAGE_COLUMN } from '@/lib/styles';
import { BoardWindow } from '@/product/BoardWindow';
import type { Leaderboard, PostSummary } from '@/types';

type TopPostsProps = {
  board: Leaderboard;
  /** The newest public check, for the line under the board, or null before the first. */
  latest: PostSummary | null;
  now: number;
};

/** The home page's look at this week's board: the top ten and a link to all of it. */
export const TopPosts = ({ board, latest, now }: TopPostsProps) => (
  <section
    id="board"
    aria-labelledby="board-heading"
    className={`${PAGE_COLUMN} scroll-mt-20 pt-24`}
  >
    <h2 id="board-heading" className="mb-5 text-3xl font-semibold tracking-tight md:text-4xl">
      This week&apos;s top posts
    </h2>
    <BoardWindow
      posts={board.posts.slice(0, 10)}
      latest={latest}
      now={now}
      empty={
        <p className="px-3 py-6 text-sm text-muted-foreground md:px-4">
          No post checked this week yet. Paste yours above to open the board.
        </p>
      }
      more={
        board.posts.length === 0 ? null : (
          <Link
            href={LEADERBOARD_PATH}
            className="shrink-0 underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground"
          >
            See all {formatCount(board.posts.length)}
          </Link>
        )
      }
    />
  </section>
);
