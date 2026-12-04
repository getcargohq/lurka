/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import type { Metadata } from 'next';
import { getNewestSummary } from '@/lib/board';
import { LEADERBOARD_PATH } from '@/lib/routes';
import { LeaderboardScreen } from '@/product/LeaderboardScreen';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicOverview } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export const metadata: Metadata = {
  title: 'Leaderboard',
  description:
    'The posts on X and LinkedIn checked on Lurka this week, ranked by the people who could buy.'
};

export default async function LeaderboardRoute() {
  const now = Date.now();
  const [account, overview] = await Promise.all([
    getFrameAccount(LEADERBOARD_PATH),
    getPublicOverview(now)
  ]);
  const reads =
    overview.featured !== null ? [overview.featured, ...overview.others] : overview.others;
  return (
    <PublicFrame account={account} footer="checkAgain">
      <LeaderboardScreen board={overview.board} latest={getNewestSummary(reads)} now={now} />
    </PublicFrame>
  );
}
