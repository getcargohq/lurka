/** An X account as the `x` connector describes it, read into plain fields. */
export type XUser = {
  userID: string;
  handle: string;
  name: string;
  bio: string;
  location: string;
  followersCount: number;
  followingCount: number;
  postCount: number;
  isVerified: boolean;
  createdAt: string;
  profileImageURL: string;
  website: string;
};

export type XPost = {
  postID: string;
  text: string;
  createdAt: string;
  likeCount: number;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  viewCount: number;
  author: XUser;
};

/** A reply, a quote, or one of someone's own recent posts. */
export type XWrittenPost = {
  postID: string;
  text: string;
  createdAt: string;
  author: XUser;
  /** The post this one quotes, or empty, with its author and text. */
  quotedPostID: string;
  quotedHandle: string;
  quotedText: string;
  /** A repost carries someone else's post: its author is in `repostedHandle`. */
  isRepost: boolean;
  repostedHandle: string;
  repostedText: string;
};

/** X's reposts, replies and quotes, and LinkedIn's reactions and comments. */
export type EngagementKind = 'repost' | 'reply' | 'quote' | 'reaction' | 'comment';

/** One thing someone did on a post. Reposts and reactions carry no text or time. */
export type Engagement = {
  kind: EngagementKind;
  /** Their own reply or quote, to answer it on X. Empty for a repost. */
  postID: string;
  text: string;
  /** Empty when X does not say. */
  at: string;
};

/** One person who engaged with the post, however many times. */
export type Engager = {
  user: XUser;
  engagements: Engagement[];
};

/** What was read from X for one post, after the filters. */
export type PostEngagement = {
  post: XPost;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  people: Engager[];
  /** People counted on the post but not read, such as reactions past what a read can sort. */
  unreadCount: number;
};

export type EngagementSources = {
  post: XPost;
  reposters: XUser[];
  /** LinkedIn's reactions and comments, none on X. */
  reactors: XUser[];
  comments: XWrittenPost[];
  replies: XWrittenPost[];
  quotes: XWrittenPost[];
};
