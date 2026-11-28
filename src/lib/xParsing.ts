import type { XPost, XUser, XWrittenPost } from '../types';

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord {
  return typeof value === 'object' && value !== null && Array.isArray(value) === false
    ? (value as RawRecord)
    : {};
}

function readText(record: RawRecord, key: string): string {
  const value = record[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function readCount(record: RawRecord, key: string): number {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value) === true) return value;
  if (typeof value === 'string' && /^\d+$/.test(value) === true) return Number(value);
  return 0;
}

/** A list action's output: an array of records, anything else as none. */
export function readRecords(value: unknown): RawRecord[] {
  return Array.isArray(value) === true ? (value as unknown[]).map(asRecord) : [];
}

/** Handles come with or without the @, and in any case. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@/, '').toLowerCase();
}

/** The user fields the `x` connector returns, on a reposter or on a post's `author`. */
export function readXUser(value: unknown): XUser {
  const record = asRecord(value);
  return {
    userID: readText(record, 'user_id'),
    handle: readText(record, 'handle').replace(/^@/, ''),
    name: readText(record, 'name'),
    bio: readText(record, 'bio'),
    location: readText(record, 'location'),
    followersCount: readCount(record, 'followers_count'),
    followingCount: readCount(record, 'following_count'),
    postCount: readCount(record, 'tweet_count'),
    isVerified: record.verified === true,
    createdAt: readText(record, 'created_at'),
    profileImageURL: readText(record, 'profile_image_url'),
    website: readText(record, 'website')
  };
}

/** `getPostDetails`. */
export function readXPost(value: unknown): XPost {
  const record = asRecord(value);
  return {
    postID: readText(record, 'tweet_id'),
    text: readText(record, 'text'),
    createdAt: readText(record, 'created_at'),
    likeCount: readCount(record, 'like_count'),
    repostCount: readCount(record, 'retweet_count'),
    replyCount: readCount(record, 'reply_count'),
    quoteCount: readCount(record, 'quote_count'),
    viewCount: readCount(record, 'view_count'),
    author: readXUser(record.author)
  };
}

/** One item of `getPostComments` or `getQuoteTweets`. */
export function readWrittenPost(value: unknown): XWrittenPost {
  const record = asRecord(value);
  return {
    postID: readText(record, 'tweet_id'),
    text: readText(record, 'text'),
    createdAt: readText(record, 'created_at'),
    author: readXUser(record.author),
    quotedPostID: readText(asRecord(record.quoted_tweet), 'tweet_id')
  };
}
