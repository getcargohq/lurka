import { ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';
import { formatCount } from '@/lib/format';
import { leaderboardPath } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { Leaderboard } from '@/types';

/** Authors whose faces stand for this week's checks under the paste box. */
const heroProofFaces = 5;

/**
 * Proof under the paste box: the faces of this week's checked posts and what was found in them,
 * linking to the board. Nothing shows before the week's first post with a buyer.
 */
export const HeroProof = ({ board }: { board: Leaderboard }) => {
  if (board.posts.length === 0) return null;
  const buyers = board.posts.reduce((sum, entry) => sum + entry.couldBuy, 0);
  const engaged = board.posts.reduce((sum, entry) => sum + entry.engaged, 0);
  // Distinct posts with an answer this week: the daily counters count attempts, retries included.
  const posts = board.posts.length;
  return (
    <Link
      href={leaderboardPath}
      className="group flex w-fit max-w-full items-center gap-3 rounded-2xl border bg-card py-1.5 pr-4 pl-1.5 shadow-sm sm:rounded-full"
    >
      <span className="flex shrink-0 -space-x-2">
        {board.posts.slice(0, heroProofFaces).map((entry) => (
          <PersonAvatar
            key={entry.post.postID}
            name={entry.post.authorName !== '' ? entry.post.authorName : entry.post.authorHandle}
            seed={entry.post.authorHandle}
            picture={entry.post.authorImageURL}
            size="sm"
            isInk
            className="ring-2 ring-card"
          />
        ))}
      </span>
      <span className="min-w-0 text-sm text-pretty text-secondary-foreground">
        <b className="font-semibold text-buyer-text tabular-nums">{formatCount(buyers)}</b>{' '}
        {buyers === 1 ? 'buyer' : 'buyers'} found among{' '}
        <b className="font-semibold text-foreground tabular-nums">{formatCount(engaged)}</b> people,
        in <span className="tabular-nums">{formatCount(posts)}</span>{' '}
        {posts === 1 ? 'post' : 'posts'} this week
      </span>
      <ArrowRightIcon
        className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
};
