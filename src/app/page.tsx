import { Landing } from '@/product/Landing';
import { PublicFrame } from '@/product/PublicFrame';
import { getDemoPublicResult, launchPostID } from '@/server/data/demo';
import { getWeeklyCheckCount } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export default async function HomeRoute() {
  const [account, weeklyCheckCount] = await Promise.all([
    getFrameAccount('/app/posts'),
    getWeeklyCheckCount()
  ]);
  // Our launch is the page's example on every server: its counts are fixed, read on 2026-11-27.
  const example = getDemoPublicResult(launchPostID, null, Date.now());
  if (example.outcome !== 'done') throw new Error('The launch example is missing.');
  return (
    <PublicFrame account={account}>
      <Landing example={example.summary} weeklyCheckCount={weeklyCheckCount} now={Date.now()} />
    </PublicFrame>
  );
}
