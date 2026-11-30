/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import { Landing } from '@/product/Landing';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicOverview } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

export default async function HomeRoute() {
  const now = Date.now();
  const [account, overview] = await Promise.all([
    getFrameAccount('/app/posts'),
    getPublicOverview(now)
  ]);
  return (
    <PublicFrame account={account}>
      <Landing
        featured={overview.featured}
        others={overview.others}
        board={overview.board}
        now={now}
      />
    </PublicFrame>
  );
}
