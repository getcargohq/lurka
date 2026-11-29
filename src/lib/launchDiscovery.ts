import type { LaunchCandidate, LaunchSkip, LaunchVerdict } from '../types';
import { autopostConfig } from './lurkaConfig';

const hourMilliseconds = 60 * 60 * 1000;
const dayMilliseconds = 24 * hourMilliseconds;

/** Recent search's query: any launch phrase, in English, never a repost or a reply. */
export function buildLaunchQuery(
  phrases: readonly string[] = autopostConfig.searchPhrases
): string {
  const quoted = phrases.map((phrase) => `"${phrase.replace(/"/g, '')}"`).join(' OR ');
  return `(${quoted}) lang:en -is:retweet -is:reply`;
}

/** X wants whole seconds, and an end time at least 10 seconds in the past. */
function toSearchTime(milliseconds: number): string {
  return `${new Date(milliseconds).toISOString().slice(0, 19)}Z`;
}

/** The ages a launch is posted at: old enough to have settled, recent enough to be news. */
export function getLaunchWindow(now: number): { startTime: string; endTime: string } {
  return {
    startTime: toSearchTime(now - autopostConfig.maxAgeHours * hourMilliseconds),
    endTime: toSearchTime(now - autopostConfig.minAgeHours * hourMilliseconds)
  };
}

/** How much a launch got people talking: replies, reposts and quotes, weighted. */
export function getLaunchScore(candidate: LaunchCandidate): number {
  const { weights } = autopostConfig;
  return (
    candidate.replyCount * weights.reply +
    candidate.repostCount * weights.repost +
    candidate.quoteCount * weights.quote
  );
}

function isInWindow(createdAt: string, now: number): boolean {
  const age = now - Date.parse(createdAt);
  if (Number.isFinite(age) === false) return false;
  return (
    age >= autopostConfig.minAgeHours * hourMilliseconds &&
    age <= autopostConfig.maxAgeHours * hourMilliseconds
  );
}

/** Why a launch is not worth reading, from simple signs of bots, giveaways and shills. */
function getSkipReason(
  candidate: LaunchCandidate,
  accountID: string,
  now: number
): LaunchSkip | null {
  const { author } = candidate;
  if (author === null) return 'unknownAuthor';
  if (author.userID === accountID) return 'ownPost';
  if (isInWindow(candidate.createdAt, now) === false) return 'outsideWindow';
  const age = now - Date.parse(author.createdAt);
  if (Number.isFinite(age) === false || age < autopostConfig.minAccountAgeDays * dayMilliseconds) {
    return 'youngAccount';
  }
  if (author.followersCount < autopostConfig.minFollowers) return 'fewFollowers';
  if (
    autopostConfig.botHandlePattern.test(author.handle) === true ||
    autopostConfig.botBioPattern.test(author.description) === true
  ) {
    return 'botAccount';
  }
  if (autopostConfig.giveawayPattern.test(candidate.text) === true) return 'giveaway';
  if (candidate.cashtagCount > 0 || autopostConfig.cryptoPattern.test(candidate.text) === true) {
    return 'crypto';
  }
  if (autopostConfig.notProductPattern.test(candidate.text) === true) return 'notProduct';
  if (
    candidate.hashtagCount > autopostConfig.maxHashtags ||
    candidate.mentionCount > autopostConfig.maxMentions
  ) {
    return 'tagSpam';
  }
  if (
    candidate.replyCount < autopostConfig.minReplies ||
    getLaunchScore(candidate) < autopostConfig.minScore
  ) {
    return 'lowEngagement';
  }
  return null;
}

export function checkLaunch(
  candidate: LaunchCandidate,
  accountID: string,
  now: number
): LaunchVerdict {
  const reason = getSkipReason(candidate, accountID, now);
  return reason === null ? { outcome: 'kept' } : { outcome: 'skipped', reason };
}

/**
 * The launches worth reading, best first: each passes the filters, and an author appears once
 * with their best post. Skips are counted by reason.
 */
export function rankLaunches(
  candidates: LaunchCandidate[],
  accountID: string,
  now: number
): { ranked: LaunchCandidate[]; skipped: Partial<Record<LaunchSkip, number>> } {
  const skipped: Partial<Record<LaunchSkip, number>> = {};
  const countSkip = (reason: LaunchSkip) => {
    const count = skipped[reason];
    skipped[reason] = (count !== undefined ? count : 0) + 1;
  };
  const kept = candidates.filter((candidate) => {
    const verdict = checkLaunch(candidate, accountID, now);
    if (verdict.outcome === 'skipped') countSkip(verdict.reason);
    return verdict.outcome === 'kept';
  });
  const sorted = [...kept].sort((left, right) => {
    const difference = getLaunchScore(right) - getLaunchScore(left);
    if (difference !== 0) return difference;
    return left.postID < right.postID ? -1 : 1;
  });
  const authors = new Set<string>();
  const ranked = sorted.filter((candidate) => {
    const authorID = candidate.author !== null ? candidate.author.userID : '';
    if (authors.has(authorID) === true) {
      countSkip('sameAuthor');
      return false;
    }
    authors.add(authorID);
    return true;
  });
  return { ranked, skipped };
}
