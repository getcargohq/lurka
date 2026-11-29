/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import { Landing } from '@/product/Landing';
import { PublicFrame } from '@/product/PublicFrame';
import {
  getRecentPublicReads,
  getWeeklyCheckCount,
  getWeeklyLeaderboard
} from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export default async function HomeRoute() {
  const now = Date.now();
  const [account, weeklyCheckCount, recent, board] = await Promise.all([
    getFrameAccount('/app/posts'),
    getWeeklyCheckCount(),
    getRecentPublicReads(),
    getWeeklyLeaderboard(now)
  ]);
  return (
    <PublicFrame account={account}>
      <Landing
        featured={recent.featured}
        others={recent.others}
        weeklyCheckCount={weeklyCheckCount}
        board={board}
        now={now}
      />
    </PublicFrame>
  );
}
