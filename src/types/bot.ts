/** Who wrote a mention, as the reply bot's abuse rules need it. */
export type MentionAuthor = {
  userID: string;
  createdAt: string;
  followersCount: number;
};

/** The post a mention replies to, when X expanded it. */
export type RepliedToPost = {
  postID: string;
  authorID: string;
  text: string;
};

/** A post that mentions the bot account, from X's mentions timeline. */
export type BotMention = {
  mentionID: string;
  text: string;
  authorID: string;
  createdAt: string;
  /** Null when the mention replies to nothing. */
  repliedToID: string | null;
  /** The thread's first post; the mention's own id when it starts a thread. */
  conversationID: string;
  /** Null when X did not expand it: deleted, protected, or no reply at all. */
  repliedTo: RepliedToPost | null;
  /** Links in the mention, expanded from X's short links. */
  linkURLs: string[];
  /** Null when X did not expand the author. */
  author: MentionAuthor | null;
};

export type MentionsPage = {
  mentions: BotMention[];
  /** The newest mention on the page, null when it is empty. */
  newestID: string | null;
  /** The next, older page, null on the last one. */
  nextToken: string | null;
};

export type MentionsRequest = {
  sinceID: string | null;
  paginationToken: string | null;
};

export type ReplyRequest = {
  text: string;
  inReplyToID: string;
};

/** The X calls the reply bot makes, behind a port so tests use a fake. */
export type BotXClient = {
  getMentions: (request: MentionsRequest) => Promise<MentionsPage>;
  postReply: (request: ReplyRequest) => Promise<void>;
};

/**
 * Posts as the bot account through the browser session it synced with Cargo's X integration,
 * so X takes them as the account's own: a reply may go under any post, mentioned or not.
 */
export type XWriter = {
  post: (text: string) => Promise<void>;
  reply: (request: XReplyRequest) => Promise<void>;
};

export type XReplyRequest = {
  postID: string;
  text: string;
};

/** OAuth 1.0a user context for the bot account. */
export type BotCredentials = {
  consumerKey: string;
  consumerSecret: string;
  accessToken: string;
  accessSecret: string;
};

/** The bot account on X API v2, for reads only: posts go through the `XWriter`. */
export type XApi = {
  get: (path: string, parameters: Record<string, string>) => Promise<unknown>;
};

/**
 * The bot account from the environment: its X API credentials for reads, and the id Cargo's X
 * integration knows its synced session by, for posts. Or the names still missing.
 */
export type XAccountResult =
  | {
      outcome: 'found';
      credentials: BotCredentials;
      account: BotAccount;
      syncedAccountID: string;
    }
  | { outcome: 'missing'; names: string[] };

/** What OAuth 1.0a signs: the method, the URL with its query, and any form-encoded body. */
export type OAuthRequest = {
  method: string;
  url: string;
  formParameters: Record<string, string>;
};

export type BotLimits = {
  dailyReplies: number;
  authorDailyReplies: number;
  minAccountAgeDays: number;
  minFollowers: number;
};

export type BotAccount = {
  userID: string;
  handle: string;
};

export type BotSettings =
  | { outcome: 'off' }
  | { outcome: 'missing'; names: string[] }
  | {
      outcome: 'on';
      credentials: BotCredentials;
      account: BotAccount;
      syncedAccountID: string;
      limits: BotLimits;
    };

/** A mention accepted and waiting for its read to finish. */
export type PendingReply = {
  mentionID: string;
  postID: string;
  authorID: string;
  at: string;
};

export type MentionSkip =
  | 'ownPost'
  | 'tooOld'
  | 'unknownAuthor'
  | 'youngAccount'
  | 'fewFollowers'
  | 'noTarget'
  | 'botThread'
  | 'duplicate'
  | 'postRecentlyAnswered'
  | 'authorCap'
  | 'dailyCap'
  | 'readRefused';

export type MentionVerdict =
  | { outcome: 'accepted'; postID: string }
  | { outcome: 'skipped'; reason: MentionSkip };

export type BotTickCounts = {
  mentionCount: number;
  accepted: number;
  skipped: Partial<Record<MentionSkip, number>>;
  replied: number;
  dropped: number;
};

export type BotTickReport = { outcome: 'busy' } | ({ outcome: 'ticked' } & BotTickCounts);

/** New mentions read in one tick, newest first. */
export type MentionsRead = { mentions: BotMention[]; newestID: string | null };

/** What a waiting reply turns into on this tick. */
export type PendingStep =
  | { outcome: 'wait' }
  | { outcome: 'drop' }
  | { outcome: 'reply'; text: string };
