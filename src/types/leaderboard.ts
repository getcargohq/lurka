export type LeaderboardEntry = {
  postID: string;
  launch: string;
  handle: string;
  views: number;
  engaged: number;
  couldBuy: number;
};

export type Leaderboard = {
  weekOf: string;
  isSample: boolean;
  note: string;
  entries: LeaderboardEntry[];
};

export type RankedLaunch = LeaderboardEntry & {
  rank: number;
  buyersPerTenThousandViews: number;
};
