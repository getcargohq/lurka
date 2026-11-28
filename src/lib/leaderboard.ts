import { z } from 'zod';
import type { Leaderboard, RankedLaunch } from '../types';

const zodLeaderboard = z.object({
  weekOf: z.string(),
  isSample: z.boolean(),
  entries: z.array(
    z.object({
      company: z.string(),
      handle: z.string(),
      launch: z.string(),
      views: z.number().nonnegative(),
      engaged: z.number().nonnegative(),
      couldBuy: z.number().nonnegative()
    })
  )
});

/** The week's launches, most people who could buy first, ties broken by the share of them. */
export function rankLaunches(board: Leaderboard): RankedLaunch[] {
  return board.entries
    .map((entry) => ({
      ...entry,
      rank: 0,
      share: entry.engaged > 0 ? entry.couldBuy / entry.engaged : 0
    }))
    .sort((left, right) =>
      right.couldBuy !== left.couldBuy ? right.couldBuy - left.couldBuy : right.share - left.share
    )
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function parseLeaderboard(value: unknown): Leaderboard {
  return zodLeaderboard.parse(value);
}
