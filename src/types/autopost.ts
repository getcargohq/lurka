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
  /** The handles the post @mentions, without the @, as X read them. */
  mentionedHandles: string[];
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

/** A post on our own timeline: the digest. */
export type AutopostPostRequest = {
  text: string;
};

/** A reply under a launch post, with that launch's read. */
export type AutopostReplyRequest = {
  postID: string;
  text: string;
};

/** The X calls autopost makes, behind a port so tests use a fake. */
export type AutopostXClient = {
  searchRecent: (request: LaunchSearchRequest) => Promise<LaunchSearchPage>;
  reply: (request: AutopostReplyRequest) => Promise<void>;
  post: (request: AutopostPostRequest) => Promise<void>;
};

/** A post the launch check called a product launch, and the company it launches for. */
export type LaunchConfirmation = {
  postID: string;
  /** The company's X handle without the @, as the model picked it; null when it named none. */
  companyHandle: string | null;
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
      syncedAccountID: string;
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
  /** Replies sent under launches. */
  replied: number;
  dropped: number;
  isDigestPosted: boolean;
  /** What a dry run would have posted, replies and digest alike. */
  wouldPost: string[];
};

export type AutopostTickReport = { outcome: 'busy' } | ({ outcome: 'ticked' } & AutopostTickCounts);

/** What a pending launch turns into on this tick. */
export type AutopostStep =
  | { outcome: 'wait' }
  | { outcome: 'drop' }
  | { outcome: 'reply'; text: string };

/** One of yesterday's finished reads, as the digest weighs it. */
export type AutopostDigestRead = {
  postID: string;
  summary: PostSummary;
  answerURL: string;
  /** The launching company's handle, when the launch check found one in the post. */
  companyHandle: string | null;
};

/** The digest's text, and the launches it lists. */
export type AutopostDigest = {
  text: string;
  postIDs: string[];
};

/** What one reply attempt did with its launch. */
export type AutopostReplyResult = 'replied' | 'kept' | 'dropped';

/** The launch check: the launches it kept, in ranked order, with their companies; or why it failed. */
export type LaunchCheckResult =
  | { outcome: 'checked'; kept: LaunchCandidate[]; confirmations: LaunchConfirmation[] }
  | { outcome: 'failed'; failure: string };

/** The day's search: the launches found, or why X refused. */
export type LaunchSearchResult =
  | { outcome: 'found'; candidates: LaunchCandidate[] }
  | { outcome: 'failed'; failure: string };
