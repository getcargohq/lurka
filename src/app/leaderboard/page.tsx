import type { Metadata } from 'next';
import { formatDate } from '@/lib/format';
import { LeaderboardTable, SampleNote } from '@/product/LeaderboardTable';
import { PublicFrame } from '@/product/PublicFrame';
import { readFrameAccount } from '@/server/frameAccount';
import { getLeaderboard } from '@/server/leaderboard';

export const metadata: Metadata = { title: 'This week’s launches' };

export default async function LeaderboardRoute() {
  const { board, launches } = getLeaderboard();
  return (
    <PublicFrame account={await readFrameAccount('/leaderboard')} isWide>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">This week’s launches</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Launches on X in the week of {formatDate(board.weekOf)}, ranked by how many people who
          could buy they reached.
        </p>
      </div>
      <SampleNote board={board} />
      <LeaderboardTable launches={launches} />
    </PublicFrame>
  );
}
