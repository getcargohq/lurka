import type { PostCard } from './analysis';

/** One post on the week's leaderboard: counts and the post, never anyone who engaged. */
export type RankedPost = {
  rank: number;
  post: PostCard;
  engaged: number;
  couldBuy: number;
  /** From 0 to 1: who could buy over everyone who engaged. */
  share: number;
};

export type Leaderboard = {
  /** Monday 00:00 UTC of the week, as an ISO date. */
  weekStart: string;
  posts: RankedPost[];
};
