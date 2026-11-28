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

/** A reply or a quote: what someone wrote, and when. */
export type XWrittenPost = {
  postID: string;
  text: string;
  createdAt: string;
  author: XUser;
  quotedPostID: string;
};

export type EngagementKind = 'repost' | 'reply' | 'quote';

/** One person who engaged with the post, however many times. */
export type Engager = {
  user: XUser;
  engagements: EngagementKind[];
  texts: string[];
};

/** What was read from X for one post, after the filters. */
export type PostEngagement = {
  post: XPost;
  reposters: XUser[];
  replies: XWrittenPost[];
  quotes: XWrittenPost[];
  people: Engager[];
};
