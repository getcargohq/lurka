import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { LoopStats } from '@/product/LoopStats';
import { PublicFrame } from '@/product/PublicFrame';
import { getFrameAccount } from '@/server/frameAccount';
import { getLoopDays, isStatsKey } from '@/server/loopStats';

export const metadata: Metadata = { title: 'Loop', robots: { index: false, follow: false } };

type StatsRouteProps = { params: Promise<{ key: string }> };

/** The team's view of the share loop, at a path only LURKA_STATS_KEY opens. */
export default async function StatsRoute({ params }: StatsRouteProps) {
  const { key } = await params;
  if (isStatsKey(key) === false) notFound();
  await connection();
  const [account, days] = await Promise.all([getFrameAccount('/'), getLoopDays(Date.now(), 14)]);
  return (
    <PublicFrame account={account}>
      <LoopStats days={days} />
    </PublicFrame>
  );
}
