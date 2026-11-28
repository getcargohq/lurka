import type { Leaderboard, RankedLaunch } from '../types';
import { computeBuyersPerTenThousandViews } from './format';
import { leaderboardSchema } from './validators';

/** The week's launches, most buyers first, ties broken by buyers per 10K views. */
export function rankLaunches(board: Leaderboard): RankedLaunch[] {
  return board.entries
    .map((entry) => ({
      ...entry,
      rank: 0,
      buyersPerTenThousandViews: computeBuyersPerTenThousandViews(entry.couldBuy, entry.views)
    }))
    .sort((left, right) => {
      if (right.couldBuy !== left.couldBuy) return right.couldBuy - left.couldBuy;
      return right.buyersPerTenThousandViews - left.buyersPerTenThousandViews;
    })
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function readLeaderboard(value: unknown): Leaderboard {
  return leaderboardSchema.parse(value);
}
