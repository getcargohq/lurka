import type { PostSummary } from './analysis';
import type { BotAccount, BotCredentials } from './bot';

/** The author of a launch post, as X's recent search expands it. */
export type LaunchAuthor = {
  userID: string;
  handle: string;
  description: string;
  createdAt: string;
  followersCount: number;
  followingCount: number;
};

/** A post from X's recent search that may be a launch worth reading. */
export type LaunchCandidate = {
  postID: string;
  text: string;
  createdAt: string;
  replyCount: number;
  repostCount: number;
  quoteCount: number;
  likeCount: number;
  cashtagCount: number;
  hashtagCount: number;
  mentionCount: number;
  /** Null when X did not expand the author. */
  author: LaunchAuthor | null;
};

export type LaunchSearchRequest = {
  query: string;
  startTime: string;
  endTime: string;
  nextToken: string | null;
};

export type LaunchSearchPage = {
  candidates: LaunchCandidate[];
  /** The next page, null on the last one. */
  nextToken: string | null;
};

/** A standalone post on our own timeline: it never quotes or replies to anyone's post. */
export type AutopostPostRequest = {
  text: string;
};

/** The X calls autopost makes, behind a port so tests use a fake. */
export type AutopostXClient = {
  searchRecent: (request: LaunchSearchRequest) => Promise<LaunchSearchPage>;
  post: (request: AutopostPostRequest) => Promise<{ postID: string }>;
};

export type LaunchSkip =
  | 'ownPost'
  | 'outsideWindow'
  | 'unknownAuthor'
  | 'youngAccount'
  | 'fewFollowers'
  | 'lowEngagement'
  | 'botAccount'
  | 'giveaway'
  | 'crypto'
  | 'notProduct'
  | 'notLaunch'
  | 'tagSpam'
  | 'sameAuthor'
  | 'alreadySeen';

export type LaunchVerdict = { outcome: 'kept' } | { outcome: 'skipped'; reason: LaunchSkip };

export type AutopostLimits = {
  dailyReads: number;
  dailyPosts: number;
  discoverHourUTC: number;
  postHourUTC: number;
  digestHourUTC: number;
  isDigestEnabled: boolean;
};

export type AutopostSettings =
  | { outcome: 'off' }
  | { outcome: 'missing'; names: string[] }
  | {
      outcome: 'on';
      isDryRun: boolean;
      credentials: BotCredentials;
      account: BotAccount;
      limits: AutopostLimits;
    };

/** A launch whose read was started, waiting to be posted about once it finishes. */
export type AutopostPending = {
  postID: string;
  /** The UTC day it was picked. */
  day: string;
  pickedAt: string;
};

export type AutopostDiscovery = {
  searched: number;
  picked: string[];
  skipped: Partial<Record<LaunchSkip, number>>;
  readsStarted: number;
};

export type AutopostTickCounts = {
  isDryRun: boolean;
  discovery: AutopostDiscovery | null;
  /** Why the day's search failed this hour, null when it did not run or worked. */
  discoveryFailure: string | null;
  posted: number;
  dropped: number;
  isDigestPosted: boolean;
  /** What a dry run would have posted. */
  wouldPost: string[];
};

export type AutopostTickReport = { outcome: 'busy' } | ({ outcome: 'ticked' } & AutopostTickCounts);

/** What a pending launch turns into on this tick. */
export type AutopostStep =
  | { outcome: 'wait' }
  | { outcome: 'drop' }
  | { outcome: 'post'; text: string };

/** One of yesterday's finished reads, as the digest weighs it. */
export type AutopostDigestRead = {
  postID: string;
  summary: PostSummary;
  answerURL: string;
};

/** The digest's text, and the launches it lists. */
export type AutopostDigest = {
  text: string;
  postIDs: string[];
};

/** What one launch post attempt did with its launch. */
export type AutopostPostResult = 'posted' | 'kept' | 'dropped';

/** The day's search: the launches found, or why X refused. */
export type LaunchSearchResult =
  | { outcome: 'found'; candidates: LaunchCandidate[] }
  | { outcome: 'failed'; failure: string };
