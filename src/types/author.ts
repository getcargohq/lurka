import type { PostSummary } from './analysis';
import type { RankedPost } from './leaderboard';

/** Every answered public post by one author, for their page: who they are and the totals. */
export type AuthorOverview = {
  handle: string;
  name: string;
  imageURL: string;
  /** Most people who could buy first. */
  posts: RankedPost[];
  /** The newest answer, for the line under the posts. */
  latest: PostSummary;
  engaged: number;
  couldBuy: number;
  /** Answered posts someone engaged with: what decides whether the page is listed in search. */
  indexablePostCount: number;
};

/** The link from a result page to its author's page, when the author has more than this post. */
export type AuthorLink = {
  path: string;
  postCount: number;
};
