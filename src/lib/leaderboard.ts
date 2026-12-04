import type { Leaderboard, PostSummary, RankedPost } from '../types';

const DAY_MILLISECONDS = 86_400_000;

/**
 * The week's public reads, most people who could buy first, ties broken by the share of them,
 * then by the newer read. A post nobody could buy from is not on the board.
 */
export function rankPosts(summaries: PostSummary[], now: number, size: number): Leaderboard {
  const weekStart = getWeekStart(now);
  const thisWeek = summaries.filter((summary) => Date.parse(summary.judgedAt) >= weekStart);
  return {
    weekStart: new Date(weekStart).toISOString().slice(0, 10),
    posts: rankByBuyers(thisWeek, size)
  };
}

/** Public reads from any week, ranked the board's way: the proof a guide page shows. */
export function rankProofPosts(summaries: PostSummary[], count: number): RankedPost[] {
  return rankByBuyers(summaries, count);
}

/**
 * The answer the landing shows as proof: the most people who could buy among the newest reads,
 * then the rest newest first. Posts nobody could buy from are left out.
 */
export function pickRecent(
  summaries: PostSummary[],
  count: number
): { featured: PostSummary | null; others: PostSummary[] } {
  const withBuyers = summaries.filter((summary) => summary.breakdown.couldBuy > 0).slice(0, count);
  const featured = withBuyers.reduce<PostSummary | null>(
    (best, summary) =>
      best === null || summary.breakdown.couldBuy > best.breakdown.couldBuy ? summary : best,
    null
  );
  return {
    featured,
    others: withBuyers.filter((summary) => summary !== featured)
  };
}

/** Every one of the reads, ranked the board's way, those nobody could buy from included. */
export function rankAllPosts(summaries: PostSummary[]): RankedPost[] {
  return summaries
    .map((summary) => ({
      rank: 0,
      post: summary.post,
      engaged: summary.counts.engaged,
      couldBuy: summary.breakdown.couldBuy,
      share: summary.counts.engaged > 0 ? summary.breakdown.couldBuy / summary.counts.engaged : 0,
      judgedAt: Date.parse(summary.judgedAt)
    }))
    .sort((left, right) => {
      if (right.couldBuy !== left.couldBuy) return right.couldBuy - left.couldBuy;
      if (right.share !== left.share) return right.share - left.share;
      return right.judgedAt - left.judgedAt;
    })
    .map(({ judgedAt: _judgedAt, ...entry }, index) => ({ ...entry, rank: index + 1 }));
}

function rankByBuyers(summaries: PostSummary[], size: number): RankedPost[] {
  return rankAllPosts(summaries.filter((summary) => summary.breakdown.couldBuy > 0)).slice(0, size);
}

/** Monday 00:00 UTC of the week `now` falls in: the leaderboard starts over every Monday. */
function getWeekStart(now: number): number {
  const day = new Date(now);
  const midnight = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  return midnight - daysSinceMonday * DAY_MILLISECONDS;
}
