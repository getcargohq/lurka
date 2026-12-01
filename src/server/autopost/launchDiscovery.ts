import { AUTOPOST_CONFIG } from '../../lib/lurkaConfig';
import type { LaunchCandidate, LaunchSkip, LaunchVerdict } from '../../types';

const HOUR_MILLISECONDS = 60 * 60 * 1000;
const DAY_MILLISECONDS = 24 * HOUR_MILLISECONDS;

/** Recent search's query: any launch phrase, in English, never a repost or a reply. */
export function buildLaunchQuery(
  phrases: readonly string[] = AUTOPOST_CONFIG.searchPhrases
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
    startTime: toSearchTime(now - AUTOPOST_CONFIG.maxAgeHours * HOUR_MILLISECONDS),
    endTime: toSearchTime(now - AUTOPOST_CONFIG.minAgeHours * HOUR_MILLISECONDS)
  };
}

/** How much a launch got people talking: replies, reposts and quotes, weighted. */
export function getLaunchScore(candidate: LaunchCandidate): number {
  const { weights } = AUTOPOST_CONFIG;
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
    age >= AUTOPOST_CONFIG.minAgeHours * HOUR_MILLISECONDS &&
    age <= AUTOPOST_CONFIG.maxAgeHours * HOUR_MILLISECONDS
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
  if (
    Number.isFinite(age) === false ||
    age < AUTOPOST_CONFIG.minAccountAgeDays * DAY_MILLISECONDS
  ) {
    return 'youngAccount';
  }
  if (author.followersCount < AUTOPOST_CONFIG.minFollowers) return 'fewFollowers';
  if (
    AUTOPOST_CONFIG.botHandlePattern.test(author.handle) === true ||
    AUTOPOST_CONFIG.botBioPattern.test(author.description) === true
  ) {
    return 'botAccount';
  }
  if (AUTOPOST_CONFIG.giveawayPattern.test(candidate.text) === true) return 'giveaway';
  if (candidate.cashtagCount > 0 || AUTOPOST_CONFIG.cryptoPattern.test(candidate.text) === true) {
    return 'crypto';
  }
  if (AUTOPOST_CONFIG.notProductPattern.test(candidate.text) === true) return 'notProduct';
  if (
    candidate.hashtagCount > AUTOPOST_CONFIG.maxHashtags ||
    candidate.mentionCount > AUTOPOST_CONFIG.maxMentions
  ) {
    return 'tagSpam';
  }
  if (
    candidate.replyCount < AUTOPOST_CONFIG.minReplies ||
    getLaunchScore(candidate) < AUTOPOST_CONFIG.minScore
  ) {
    return 'lowEngagement';
  }
  return null;
}

function checkLaunch(candidate: LaunchCandidate, accountID: string, now: number): LaunchVerdict {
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
