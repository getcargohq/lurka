import 'server-only';
import board from '../../data/leaderboard.json';
import { parseLeaderboard, rankLaunches } from '../lib/leaderboard';
import type { Leaderboard, RankedLaunch } from '../types';

/** v1 reads `data/leaderboard.json`, written by hand for the first edition. */
export function getLeaderboard(): { board: Leaderboard; launches: RankedLaunch[] } {
  const parsed = parseLeaderboard(board);
  return { board: parsed, launches: rankLaunches(parsed) };
}
