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
import { formatCompact, formatCount, formatPercent } from '@/lib/format';
import { homePath } from '@/lib/routes';
import { SortedByTypeSafe } from '@/product/Brand';
import type { Leaderboard, RankedLaunch } from '@/types';

type LeaderboardTableProps = {
  board: Leaderboard;
  launches: RankedLaunch[];
  /** The row to mark as ours. */
  highlightHandle: string;
};

const tones = [
  'bg-avatar-1',
  'bg-avatar-2',
  'bg-avatar-3',
  'bg-avatar-4',
  'bg-avatar-5',
  'bg-avatar-6',
  'bg-avatar-7',
  'bg-avatar-8'
];

/** The week's launches on X, ranked by the people who engaged and could buy. Not views. */
export const LeaderboardTable = ({ board, launches, highlightHandle }: LeaderboardTableProps) => (
  <section className="mx-auto flex max-w-5xl flex-col gap-6 px-4.5 pt-8 pb-14 md:px-8">
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="inline-flex h-6.5 items-center rounded-full border bg-card px-2.5 text-xs font-medium text-muted-foreground">
        Week of {board.weekOf}
        {board.isSample === true ? ' · sample data' : null}
      </span>
      <h1 className="text-4xl leading-tight font-semibold tracking-tight md:text-5xl">
        The launches that reached
        <br />
        <span className="text-buyer-text">the most buyers</span>
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-secondary-foreground md:text-lg">
        The biggest B2B launches on X this week, ranked by the people who engaged and could buy. Not
        views.
      </p>
    </div>
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10 pl-5 text-muted-foreground">#</TableHead>
            <TableHead className="text-muted-foreground">Launch</TableHead>
            <TableHead className="hidden w-24 text-muted-foreground md:table-cell">Views</TableHead>
            <TableHead className="hidden w-24 text-muted-foreground md:table-cell">
              Engaged
            </TableHead>
            <TableHead className="hidden w-36 text-muted-foreground md:table-cell">
              Share who could buy
            </TableHead>
            <TableHead className="w-24 pr-5 text-right text-muted-foreground">Could buy</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {launches.map((launch) => (
            <TableRow
              key={launch.handle}
              className={launch.handle === highlightHandle ? 'bg-buyer-subtle' : undefined}
            >
              <TableCell
                className={cn(
                  'pl-5 text-sm font-semibold tabular-nums',
                  launch.rank <= 3 ? 'text-buyer-text' : 'text-muted-foreground'
                )}
              >
                {launch.rank}
              </TableCell>
              <TableCell className="max-w-0 py-3.5">
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold text-primary-foreground',
                      tones[launch.rank % tones.length]
                    )}
                    aria-hidden="true"
                  >
                    {launch.company.charAt(0)}
                  </span>
                  <span className="flex min-w-0 flex-col leading-snug">
                    <b className="text-sm font-semibold">{launch.company}</b>
                    <span className="truncate text-xs text-muted-foreground">
                      @{launch.handle} · {launch.launch}
                    </span>
                  </span>
                </span>
              </TableCell>
              <TableCell className="hidden text-secondary-foreground tabular-nums md:table-cell">
                {formatCompact(launch.views)}
              </TableCell>
              <TableCell className="hidden text-secondary-foreground tabular-nums md:table-cell">
                {formatCount(launch.engaged)}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <span className="flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-buyer-track">
                    <span
                      className="block h-full rounded-full bg-buyer"
                      style={{ width: `${Math.round(launch.share * 100)}%` }}
                    />
                  </span>
                  <span className="w-8 text-right text-xs text-muted-foreground tabular-nums">
                    {formatPercent(launch.share)}
                  </span>
                </span>
              </TableCell>
              <TableCell className="pr-5 text-right text-base font-semibold text-buyer-text tabular-nums">
                {formatCount(launch.couldBuy)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
    <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
      <SortedByTypeSafe /> · Launching this week?
      <Link href={homePath} className="font-medium text-foreground underline underline-offset-2">
        Check your post
      </Link>
    </p>
  </section>
);
