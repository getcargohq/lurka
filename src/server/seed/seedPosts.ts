import { normalizeError } from '../../lib/errors';
import { SEED_CONFIG } from '../../lib/lurkaConfig';
import { normalizeHandle, parseRecords } from '../../lib/records';
import { zodXFallbackError } from '../../lib/validators';
import { parseWrittenPost, parseXPost } from '../../lib/xParsing';
import type { LaunchCandidate, SeedTimelineResult } from '../../types';
import { getLaunchScore } from '../autopost/launchDiscovery';

const HOUR_MILLISECONDS = 60 * 60 * 1000;

/** What X says, in Cargo's error, when the handle has no account behind it. */
const NOT_FOUND_PATTERN = /not found|does not exist|doesn't exist|no user|suspended/i;

/**
 * `x.getUserPosts` as seeding reads it: a list of posts, none at all for a handle with no
 * account, or `{ fallbackErrorMessage }` when X refused (a rate limit).
 */
export function parseSeedTimeline(output: unknown): SeedTimelineResult {
  if (Array.isArray(output) === false) {
    return { outcome: 'refused', failure: zodXFallbackError.parse(output).fallbackErrorMessage };
  }
  const records = parseRecords(output);
  return records.length > 0 ? { outcome: 'found', records } : { outcome: 'notFound' };
}

/** A failed `x.getUserPosts` call: a handle X does not know, or X refusing. */
export function getSeedTimelineFailure(error: unknown): SeedTimelineResult {
  const failure = normalizeError(error);
  return NOT_FOUND_PATTERN.test(failure) === true
    ? { outcome: 'notFound' }
    : { outcome: 'refused', failure };
}

/**
 * The account's own original posts, no replies or reposts, posted between 12 hours and 180 days
 * ago, most engaged first, as the launch check takes them.
 */
export function getSeedCandidates(
  records: unknown[],
  handle: string,
  now: number
): LaunchCandidate[] {
  const own = normalizeHandle(handle);
  return records
    .filter((record) => isOwnOriginal(record, own) === true)
    .map(parseXPost)
    .filter((post) => isInAgeWindow(post.createdAt, now) === true)
    .map(
      (post): LaunchCandidate => ({
        postID: post.postID,
        text: post.text,
        createdAt: post.createdAt,
        replyCount: post.replyCount,
        repostCount: post.repostCount,
        quoteCount: post.quoteCount,
        likeCount: post.likeCount,
        cashtagCount: 0,
        hashtagCount: 0,
        mentionCount: 0,
        mentionedHandles: [],
        author: {
          userID: post.author.userID,
          handle: post.author.handle,
          description: post.author.bio,
          createdAt: post.author.createdAt,
          followersCount: post.author.followersCount,
          followingCount: post.author.followingCount
        }
      })
    )
    .sort(compareEngagement);
}

/** How engaged a post is: replies, reposts and quotes weighed as autopost ranks launches. */
export function getSeedEngagement(candidate: LaunchCandidate): number {
  return getLaunchScore(candidate);
}

/** Whole hours since the post went up. */
export function getSeedAgeHours(candidate: LaunchCandidate, now: number): number {
  return Math.floor((now - Date.parse(candidate.createdAt)) / HOUR_MILLISECONDS);
}

/**
 * Written by the account itself, neither a repost nor a reply. A reply on X opens with the
 * handles it answers, which is the one sign the connector's posts carry of one.
 */
function isOwnOriginal(record: unknown, own: string): boolean {
  const post = parseWrittenPost(record);
  if (post.postID === '' || post.isRepost === true) return false;
  if (post.text.trimStart().startsWith('@') === true) return false;
  return post.author.handle === '' || normalizeHandle(post.author.handle) === own;
}

function isInAgeWindow(createdAt: string, now: number): boolean {
  const age = now - Date.parse(createdAt);
  if (Number.isNaN(age) === true) return false;
  return (
    age >= SEED_CONFIG.minAgeHours * HOUR_MILLISECONDS &&
    age <= SEED_CONFIG.maxAgeHours * HOUR_MILLISECONDS
  );
}

/** Most engaged first, likes breaking a tie. */
function compareEngagement(first: LaunchCandidate, second: LaunchCandidate): number {
  const difference = getSeedEngagement(second) - getSeedEngagement(first);
  return difference !== 0 ? difference : second.likeCount - first.likeCount;
}
