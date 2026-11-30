/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import type { Metadata } from 'next';
import { getNewestSummary } from '@/lib/board';
import { leaderboardPath } from '@/lib/routes';
import { LeaderboardScreen } from '@/product/LeaderboardScreen';
import { PublicFrame } from '@/product/PublicFrame';
import { getRecentPublicReads, getWeeklyLeaderboard } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export const metadata: Metadata = {
  title: 'Leaderboard',
  description: 'The posts on X checked on Lurka this week, ranked by the people who could buy.'
};

export default async function LeaderboardRoute() {
  const now = Date.now();
  const [account, board, recent] = await Promise.all([
    getFrameAccount(leaderboardPath),
    getWeeklyLeaderboard(now),
    getRecentPublicReads()
  ]);
  const reads = recent.featured !== null ? [recent.featured, ...recent.others] : recent.others;
  return (
    <PublicFrame account={account} footer="checkAgain">
      <LeaderboardScreen board={board} latest={getNewestSummary(reads)} now={now} />
    </PublicFrame>
  );
}
