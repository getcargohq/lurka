/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

import { Landing } from '@/product/Landing';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicOverview, getPublicOverviewFallback } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';
import { ResultStoreError } from '@/server/store/resultStoreError';

export default async function HomeRoute() {
  const now = Date.now();
  const [account, overview] = await Promise.all([
    getFrameAccount('/app/posts'),
    getPublicOverview(now).catch((error: unknown) => {
      if (error instanceof ResultStoreError) return getPublicOverviewFallback(now);
      throw error;
    })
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
