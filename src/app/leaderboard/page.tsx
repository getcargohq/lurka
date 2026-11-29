/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import type { Metadata } from 'next';
import { leaderboardPath } from '@/lib/routes';
import { LeaderboardTable } from '@/product/LeaderboardTable';
import { PublicFrame } from '@/product/PublicFrame';
import { getWeeklyLeaderboard } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export const metadata: Metadata = {
  title: 'Leaderboard',
  description: 'The posts on X checked on Lurka this week, ranked by the people who could buy.'
};

export default async function LeaderboardRoute() {
  const [account, board] = await Promise.all([
    getFrameAccount(leaderboardPath),
    getWeeklyLeaderboard(Date.now())
  ]);
  return (
    <PublicFrame account={account}>
      <LeaderboardTable board={board} />
    </PublicFrame>
  );
}
