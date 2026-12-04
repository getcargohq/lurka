import type { z } from 'zod';
import type { Profile, SourcePost, WrittenPost } from '../types';
import { EMPTY_X_POST, EMPTY_X_USER, zodXPost, zodXUser } from './validators';

/** The user fields the `x` connector returns, on a reposter or on a post's `author`. */
export function parseXUser(value: unknown): Profile {
  return toUser(zodXUser.catch(EMPTY_X_USER).parse(value));
}

/** `getPostDetails`, or the post itself as the first item of `getPostComments`. */
export function parseXPost(value: unknown): SourcePost {
  const raw = zodXPost.catch(EMPTY_X_POST).parse(value);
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
export function parseWrittenPost(value: unknown): WrittenPost {
  const raw = zodXPost.catch(EMPTY_X_POST).parse(value);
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
export function findPostInComments(comments: unknown[], postID: string): SourcePost | null {
  const found = comments.map(parseXPost).find((post) => post.postID === postID);
  return found !== undefined ? found : null;
}

function toUser(raw: z.infer<typeof zodXUser>): Profile {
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
