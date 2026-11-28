import type { Metadata } from 'next';
import { leaderboardPath } from '@/lib/routes';
import { LeaderboardTable } from '@/product/LeaderboardTable';
import { PublicFrame } from '@/product/PublicFrame';
import { getFrameAccount } from '@/server/frameAccount';
import { getLeaderboard } from '@/server/leaderboard';

export const metadata: Metadata = {
  title: 'Leaderboard',
  description: 'The launches on X that reached the most people who could buy, this week.'
};

export default async function LeaderboardRoute() {
  const { board, launches } = getLeaderboard();
  return (
    <PublicFrame account={await getFrameAccount(leaderboardPath)}>
      <LeaderboardTable board={board} launches={launches} highlightHandle="aureeaubert" />
    </PublicFrame>
  );
}
