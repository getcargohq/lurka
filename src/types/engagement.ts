/**
 * Someone on X or LinkedIn, read into plain fields. Fields one network does not give (LinkedIn's
 * follower counts, a reactor's photo) stay empty or zero; the handle says which network.
 */
export type Profile = {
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

/**
 * A post as its network gives it. On LinkedIn, reactions stand where reposts do, comments where
 * replies do, and reposts where quotes do.
 */
export type SourcePost = {
  postID: string;
  text: string;
  createdAt: string;
  likeCount: number;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  viewCount: number;
  author: Profile;
};

/** A reply, a quote, or one of someone's own recent posts. */
export type WrittenPost = {
  postID: string;
  text: string;
  createdAt: string;
  author: Profile;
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
  /** Their own reply or quote, to answer it on X. Empty for anything else. */
  postID: string;
  text: string;
  /** Empty when the network does not say. */
  at: string;
};

/** One person who engaged with the post, however many times. */
export type Engager = {
  user: Profile;
  engagements: Engagement[];
};

/** What was read for one post, on either network, after the filters. */
export type PostEngagement = {
  post: SourcePost;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  people: Engager[];
  /** People counted on the post but not read, such as reactions past what a read can sort. */
  unreadCount: number;
};

export type EngagementSources = {
  post: SourcePost;
  reposters: Profile[];
  /** LinkedIn's reactions and comments, none on X. */
  reactors: Profile[];
  comments: WrittenPost[];
  replies: WrittenPost[];
  quotes: WrittenPost[];
};
