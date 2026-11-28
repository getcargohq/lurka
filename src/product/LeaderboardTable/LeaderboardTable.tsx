import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@cargo-ai/ui/primitives/table';
import { formatCount } from '@/lib/format';
import { buildPostURL } from '@/lib/postURL';
import type { RankedLaunch } from '@/types';

type LeaderboardTableProps = {
  launches: RankedLaunch[];
};

/** The week's launches in a card: could buy is the score, per 10K views makes sizes comparable. */
export const LeaderboardTable = ({ launches }: LeaderboardTableProps) => (
  <div className="overflow-hidden rounded-2xl border bg-card">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 pl-5">#</TableHead>
          <TableHead>Launch</TableHead>
          <TableHead className="text-right">Views</TableHead>
          <TableHead className="text-right">Engaged</TableHead>
          <TableHead className="text-right">Could buy</TableHead>
          <TableHead className="pr-5 text-right">Per 10K views</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {launches.map((launch) => (
          <TableRow key={launch.postID}>
            <TableCell className="pl-5 text-muted-foreground tabular-nums">{launch.rank}</TableCell>
            <TableCell>
              <a
                href={buildPostURL(launch.handle, launch.postID)}
                target="_blank"
                rel="noreferrer"
                className="font-medium hover:underline"
              >
                {launch.launch}
              </a>
              <span className="block text-xs text-muted-foreground">@{launch.handle}</span>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(launch.views)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(launch.engaged)}</TableCell>
            <TableCell className="text-right font-bold tabular-nums">
              {formatCount(launch.couldBuy)}
            </TableCell>
            <TableCell className="pr-5 text-right tabular-nums">
              {launch.buyersPerTenThousandViews.toFixed(1)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
