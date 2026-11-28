import { z } from 'zod';
import type { XPost, XUser, XWrittenPost } from '../types';

const zodText = z.union([z.string(), z.number().transform(String)]).catch('');
const zodCount = z.coerce.number().pipe(z.number().nonnegative()).catch(0);

const zodUser = z.object({
  user_id: zodText,
  handle: zodText,
  name: zodText,
  bio: zodText,
  location: zodText,
  followers_count: zodCount,
  following_count: zodCount,
  tweet_count: zodCount,
  verified: z.boolean().catch(false),
  created_at: zodText,
  profile_image_url: zodText,
  website: zodText
});

const emptyUser = zodUser.parse({});

const zodPost = z.object({
  tweet_id: zodText,
  text: zodText,
  created_at: zodText,
  like_count: zodCount,
  retweet_count: zodCount,
  reply_count: zodCount,
  quote_count: zodCount,
  view_count: zodCount,
  is_retweet: z.boolean().catch(false),
  author: zodUser.catch(emptyUser),
  quoted_tweet: z
    .object({ tweet_id: zodText, text: zodText, author: zodUser.catch(emptyUser) })
    .catch({ tweet_id: '', text: '', author: emptyUser }),
  retweeted_tweet: z
    .object({ text: zodText, author: zodUser.catch(emptyUser) })
    .catch({ text: '', author: emptyUser })
});

const emptyPost = zodPost.parse({});

/** A list action's output: an array of items, anything else as none. */
export function parseRecords(value: unknown): unknown[] {
  return z.array(z.unknown()).catch([]).parse(value);
}

/** Handles come with or without the @, and in any case. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@/, '').toLowerCase();
}

/** The user fields the `x` connector returns, on a reposter or on a post's `author`. */
export function parseXUser(value: unknown): XUser {
  return toUser(zodUser.catch(emptyUser).parse(value));
}

/** `getPostDetails`, or the post itself as the first item of `getPostComments`. */
export function parseXPost(value: unknown): XPost {
  const raw = zodPost.catch(emptyPost).parse(value);
  return {
    postID: raw.tweet_id,
    text: raw.text,
    createdAt: raw.created_at,
    likeCount: raw.like_count,
    repostCount: raw.retweet_count,
    replyCount: raw.reply_count,
    quoteCount: raw.quote_count,
    viewCount: raw.view_count,
    author: toUser(raw.author)
  };
}

/** One item of `getPostComments`, `getQuoteTweets` or `getUserPosts`. */
export function parseWrittenPost(value: unknown): XWrittenPost {
  const raw = zodPost.catch(emptyPost).parse(value);
  return {
    postID: raw.tweet_id,
    text: raw.text,
    createdAt: raw.created_at,
    author: toUser(raw.author),
    quotedPostID: raw.quoted_tweet.tweet_id,
    quotedHandle: raw.quoted_tweet.author.handle.replace(/^@/, ''),
    quotedText: raw.quoted_tweet.text,
    isRepost: raw.is_retweet,
    repostedHandle: raw.retweeted_tweet.author.handle.replace(/^@/, ''),
    repostedText: raw.retweeted_tweet.text
  };
}

/**
 * `getPostDetails` answered "No post" for every post on 2026-11-28, while `getPostComments`
 * returns the post itself as its first item. The item must be that post, never a reply.
 */
export function findPostInComments(comments: unknown[], postID: string): XPost | null {
  const found = comments.map(parseXPost).find((post) => post.postID === postID);
  return found !== undefined ? found : null;
}

function toUser(raw: z.infer<typeof zodUser>): XUser {
  return {
    userID: raw.user_id,
    handle: raw.handle.replace(/^@/, ''),
    name: raw.name,
    bio: raw.bio,
    location: raw.location,
    followersCount: raw.followers_count,
    followingCount: raw.following_count,
    postCount: raw.tweet_count,
    isVerified: raw.verified,
    createdAt: raw.created_at,
    profileImageURL: raw.profile_image_url,
    website: raw.website
  };
}
