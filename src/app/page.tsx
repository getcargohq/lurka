import { Landing } from '@/product/Landing';
import { PublicFrame } from '@/product/PublicFrame';
import { getRecentPublicReads, getWeeklyCheckCount } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export default async function HomeRoute() {
  const [account, weeklyCheckCount, recent] = await Promise.all([
    getFrameAccount('/app/posts'),
    getWeeklyCheckCount(),
    getRecentPublicReads()
  ]);
  return (
    <PublicFrame account={account}>
      <Landing
        featured={recent.featured}
        others={recent.others}
        weeklyCheckCount={weeklyCheckCount}
        now={Date.now()}
      />
    </PublicFrame>
  );
}
