import 'server-only';
import board from '../../data/leaderboard.json';
import { rankLaunches, readLeaderboard } from '../lib/leaderboard';
import type { Leaderboard, RankedLaunch } from '../types';

/** v1 reads `data/leaderboard.json`; the weekly job that writes it comes later. */
export function getLeaderboard(): { board: Leaderboard; launches: RankedLaunch[] } {
  const parsed = readLeaderboard(board);
  return { board: parsed, launches: rankLaunches(parsed) };
}
