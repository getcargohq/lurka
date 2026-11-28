import type { FeedItem, PostAnalysis, PostCard, ReadProgress } from '../../../types';
import { PostNotReadableError } from '../../pipeline/pipeline.types';

/** How long a fixture read takes: long enough for the suite to see every step. */
export const fixtureReadMilliseconds = 6_000;

const progressGapMilliseconds = 250;

const fixtureFeed: FeedItem[] = [
  { description: 'RevOps lead, bio names a company', verdict: 'couldBuy' },
  { description: 'Posts about AI tools for reach', verdict: 'creator' },
  { description: 'Promoted 6 different launches this week', verdict: 'setAside' },
  { description: 'Engineers', verdict: 'other' },
  { description: 'GTM engineer, works at a matching company', verdict: 'couldBuy' },
  { description: 'Automated or engagement-farming account', verdict: 'setAside' },
  { description: 'Posts for reach', verdict: 'creator' },
  { description: 'CEO, bio names a company', verdict: 'couldBuy' }
];

type FixtureReadOptions = {
  onProgress: (progress: ReadProgress) => void;
  onPost: (post: PostCard) => void;
};

/**
 * Reads a fixture post the way the pipeline reads a real one: the post first, then progress as
 * the crowd is sorted, then the analysis, judged now. A post with no fixture cannot be read.
 */
export async function runFixtureRead(
  analysis: PostAnalysis | undefined,
  options: FixtureReadOptions
): Promise<PostAnalysis> {
  await wait(progressGapMilliseconds * 2);
  if (analysis === undefined) {
    throw new PostNotReadableError('X did not return this post. It may be deleted or private.');
  }
  options.onPost(analysis.post);
  const steps = Math.round(fixtureReadMilliseconds / progressGapMilliseconds);
  for (const step of Array.from({ length: steps }, (_, index) => index)) {
    options.onProgress(getFixtureProgress(analysis, step / steps));
    await wait(progressGapMilliseconds);
  }
  return { ...analysis, judgedAt: new Date().toISOString() };
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function getFixtureProgress(analysis: PostAnalysis, share: number): ReadProgress {
  const people = analysis.counts.people;
  const buyers = analysis.breakdown.couldBuy;
  const candidates = Math.round(buyers * 1.4);
  const feedEnd = Math.floor(share * 24);
  const feed = Array.from({ length: Math.min(4, feedEnd) }, (_, index) => {
    const item = fixtureFeed[(feedEnd - Math.min(4, feedEnd) + index) % fixtureFeed.length];
    return item !== undefined ? item : fixtureFeed[0];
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
  const sorted = Math.min(1, (share - 0.12) / 0.5);
  const checked = Math.min(1, Math.max(0, (share - 0.4) / 0.5));
  return {
    stage: sorted < 1 ? 'sorting' : 'checking',
    peopleCount: people,
    sortedCount: Math.round(sorted * people),
    candidateCount: Math.round(sorted * candidates),
    checkedCount: Math.round(checked * candidates),
    buyerCount: Math.round(checked * buyers),
    setAsideCount: Math.round(checked * analysis.breakdown.botsAndPromoters),
    feed
  };
}
