import type { FeedItem, PostSummary, PublicResult, ReadProgress } from '../../../types';

/** How long the demo pretends to read a post: long enough to see every step. */
export const demoReadMilliseconds = 9_000;

const demoFeed: FeedItem[] = [
  { description: 'RevOps lead, bio names a company', verdict: 'couldBuy' },
  { description: 'Posts about AI tools for reach', verdict: 'creator' },
  { description: 'Promoted 6 different launches this week', verdict: 'setAside' },
  { description: 'Engineers', verdict: 'other' },
  { description: 'GTM engineer, works at a matching company', verdict: 'couldBuy' },
  { description: 'Automated or engagement-farming account', verdict: 'setAside' },
  { description: 'Posts for reach', verdict: 'creator' },
  { description: 'CEO, bio names a company', verdict: 'couldBuy' }
];

/**
 * The demo's reading screen, worked out from how long ago the read started, so it needs no
 * server state and two visitors never share a read. Done once the time is up.
 */
export function simulateDemoRead(
  summary: PostSummary,
  startedAt: number,
  now: number
): PublicResult {
  const share = Math.max(0, now - startedAt) / demoReadMilliseconds;
  if (share >= 1) return { outcome: 'done', summary };
  return {
    outcome: 'running',
    startedAt: new Date(startedAt).toISOString(),
    post: summary.post,
    progress: getDemoProgress(summary, share)
  };
}

function getDemoProgress(summary: PostSummary, share: number): ReadProgress {
  const people = summary.counts.people;
  const buyers = summary.breakdown.couldBuy;
  const candidates = Math.round(buyers * 1.4);
  const feedEnd = Math.floor(share * 24);
  const feed = Array.from({ length: Math.min(4, feedEnd) }, (_, index) => {
    const item = demoFeed[(feedEnd - Math.min(4, feedEnd) + index) % demoFeed.length];
    return item !== undefined ? item : demoFeed[0];
  });
  if (share < 0.12) {
    return {
      stage: 'collecting',
      peopleCount: 0,
      sortedCount: 0,
      candidateCount: 0,
      checkedCount: 0,
      buyerCount: 0,
      setAsideCount: 0,
      feed: []
    };
  }
  const sorted = Math.min(1, (share - 0.12) / 0.6);
  const checked = Math.min(1, Math.max(0, (share - 0.4) / 0.5));
  return {
    stage: sorted < 1 ? 'sorting' : 'checking',
    peopleCount: people,
    sortedCount: Math.round(sorted * people),
    candidateCount: Math.round(sorted * candidates),
    checkedCount: Math.round(checked * candidates),
    buyerCount: Math.round(checked * buyers),
    setAsideCount: Math.round(checked * summary.breakdown.botsAndPromoters),
    feed
  };
}
