import { cn } from '@cargo-ai/ui/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@cargo-ai/ui/primitives/table';
import Link from 'next/link';
import {
  formatCompact,
  formatCount,
  formatLongDate,
  formatPercent,
  summarizePostText
} from '@/lib/format';
import { publicConfig } from '@/lib/lurkaConfig';
import { buildResultPath, homePath } from '@/lib/routes';
import { SortedByTypeSafe } from '@/product/Brand';
import { PasteBox } from '@/product/Landing';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { Leaderboard, RankedPost } from '@/types';

/** This week's public reads on X, ranked by the people who engaged and could buy. Not views. */
export const LeaderboardTable = ({ board }: { board: Leaderboard }) => {
  const openSpots = Math.max(0, publicConfig.leaderboardOpenSpots - board.posts.length);
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-7 px-4 pt-6 pb-16 md:px-8 md:pt-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
          The posts that reached <span className="text-buyer-text">the most buyers</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg">
          Every post checked on Lurka since Monday, {formatLongDate(board.weekStart)}, ranked by the
          people who engaged and could buy. Not views. It starts over every Monday.
        </p>
      </div>
      {board.posts.length === 0 ? (
        <FirstWeek />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 pl-4 text-muted-foreground md:pl-5">#</TableHead>
                <TableHead className="text-muted-foreground">Post</TableHead>
                <TableHead className="hidden w-20 text-right text-muted-foreground md:table-cell">
                  Views
                </TableHead>
                <TableHead className="hidden w-24 text-right text-muted-foreground md:table-cell">
                  Engaged
                </TableHead>
                <TableHead className="hidden w-36 text-muted-foreground md:table-cell">
                  Share who could buy
                </TableHead>
                <TableHead className="w-20 pr-4 text-right text-muted-foreground md:w-24 md:pr-5">
                  Could buy
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {board.posts.map((entry) => (
                <PostRow key={entry.post.postID} entry={entry} />
              ))}
              {Array.from({ length: openSpots }, (_, index) => board.posts.length + index + 1).map(
                (rank) => (
                  <OpenSpotRow key={rank} rank={rank} />
                )
              )}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <SortedByTypeSafe />
        <span>Numbers only: nobody who engaged is named here.</span>
      </p>
    </section>
  );
};

const PostRow = ({ entry }: { entry: RankedPost }) => {
  const { post } = entry;
  return (
    <TableRow className="relative">
      <TableCell
        className={cn(
          'pl-4 text-sm font-semibold tabular-nums md:pl-5',
          entry.rank === 1 ? 'text-buyer-text' : 'text-muted-foreground'
        )}
      >
        {entry.rank}
      </TableCell>
      <TableCell className="max-w-0 py-3.5">
        <span className="flex min-w-0 items-center gap-3">
          <PersonAvatar
            name={post.authorName !== '' ? post.authorName : post.authorHandle}
            seed={post.authorHandle}
            picture={post.authorImageURL}
            size="md"
            isInk
          />
          <span className="flex min-w-0 flex-col leading-snug">
            <Link
              href={buildResultPath(post.postID)}
              className="truncate rounded-sm text-sm font-semibold after:absolute after:inset-0 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"
            >
              @{post.authorHandle}
            </Link>
            <span className="truncate text-xs text-muted-foreground">
              {summarizePostText(post.text, 80)}
            </span>
          </span>
        </span>
      </TableCell>
      <TableCell className="hidden text-right text-secondary-foreground tabular-nums md:table-cell">
        {formatCompact(post.viewCount)}
      </TableCell>
      <TableCell className="hidden text-right text-secondary-foreground tabular-nums md:table-cell">
        {formatCount(entry.engaged)}
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <span className="flex items-center gap-2">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-buyer-track">
            <span
              className="block h-full rounded-full bg-buyer"
              style={{ width: `${Math.round(entry.share * 100)}%` }}
            />
          </span>
          <span className="w-8 text-right text-xs text-muted-foreground tabular-nums">
            {formatPercent(entry.share)}
          </span>
        </span>
      </TableCell>
      <TableCell className="pr-4 text-right text-lg font-semibold text-buyer-text tabular-nums md:pr-5">
        {formatCount(entry.couldBuy)}
      </TableCell>
    </TableRow>
  );
};

/** A place on a young board nobody has taken yet: an invitation, not a missing row. */
const OpenSpotRow = ({ rank }: { rank: number }) => (
  <TableRow className="hover:bg-transparent">
    <TableCell className="pl-4 text-sm font-semibold text-faint tabular-nums md:pl-5">
      {rank}
    </TableCell>
    <TableCell className="py-3.5" colSpan={5}>
      <span className="flex items-center gap-3">
        <span
          className="size-8 shrink-0 rounded-full border border-dashed border-foreground/25"
          aria-hidden="true"
        />
        <span className="text-sm text-muted-foreground">
          Open spot.{' '}
          <Link
            href={homePath}
            className="rounded-sm font-medium text-foreground underline underline-offset-4"
          >
            Check your post
          </Link>
        </span>
      </span>
    </TableCell>
  </TableRow>
);

/** Nobody has checked a post with buyers since Monday. */
const FirstWeek = () => (
  <div className="flex flex-col items-start gap-5 rounded-3xl border bg-card p-6 md:p-10">
    <div className="flex flex-col gap-2">
      <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
        This week’s board is empty. Be on it.
      </h2>
      <p className="max-w-lg text-sm leading-relaxed text-pretty text-muted-foreground md:text-base">
        No post with buyers has been checked since Monday. Paste a launch post and it takes the
        first spot.
      </p>
    </div>
    <PasteBox />
  </div>
);
