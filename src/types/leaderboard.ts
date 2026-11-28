export type LeaderboardEntry = {
  company: string;
  handle: string;
  launch: string;
  views: number;
  engaged: number;
  couldBuy: number;
};

export type Leaderboard = {
  weekOf: string;
  isSample: boolean;
  entries: LeaderboardEntry[];
};

export type RankedLaunch = LeaderboardEntry & {
  rank: number;
  /** From 0 to 1: who could buy over everyone who engaged. */
  share: number;
};
