import { getPendingStep } from '../../lib/botReply';
import { checkMention } from '../../lib/botRules';
import { normalizeError } from '../../lib/errors';
import { botConfig } from '../../lib/lurkaConfig';
import { zodPendingReplies, zodSinceID } from '../../lib/validators';
import type {
  BotMention,
  BotTickCounts,
  BotTickReport,
  MentionsRead,
  MentionVerdict,
  PendingReply
} from '../../types';
import type { BotTickDependencies } from './tick.types';

export const sinceIDKey = 'bot:since-id';
export const pendingKey = 'bot:pending';

const tickBucket = (minute: string) => `bot:tick:${minute}`;
const mentionBucket = (mentionID: string) => `bot:mention:${mentionID}`;
const replyBucket = (mentionID: string) => `bot:reply:${mentionID}`;
const postBucket = (postID: string, hour: string) => `bot:post:${postID}:${hour}`;
const authorBucket = (authorID: string, day: string) => `bot:author:${authorID}:${day}`;
const dailyBucket = (day: string) => `bot:replies:${day}`;

/** New mentions since the last tick, newest first, a few pages at most. */
async function getNewMentions(
  dependencies: BotTickDependencies,
  sinceID: string | null,
  paginationToken: string | null,
  pagesLeft: number
): Promise<MentionsRead> {
  const page = await dependencies.client.getMentions({ sinceID, paginationToken });
  if (page.nextToken === null || pagesLeft <= 1) {
    return { mentions: page.mentions, newestID: page.newestID };
  }
  const older = await getNewMentions(dependencies, sinceID, page.nextToken, pagesLeft - 1);
  return { mentions: [...page.mentions, ...older.mentions], newestID: page.newestID };
}

/**
 * Applies every abuse rule to one mention and starts its read. Each mention is weighed once;
 * the caps are counted first and claimed only for a mention that is answered, so a skipped
 * mention never uses up a slot.
 */
async function acceptMention(
  dependencies: BotTickDependencies,
  mention: BotMention
): Promise<MentionVerdict> {
  const { store, limits, now } = dependencies;
  const verdict = checkMention(mention, dependencies.account, limits, now);
  if (verdict.outcome === 'skipped') return verdict;
  if ((await store.claim(mentionBucket(mention.mentionID), 1)) === false) {
    return { outcome: 'skipped', reason: 'duplicate' };
  }
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const buckets = {
    post: postBucket(verdict.postID, isoNow.slice(0, 13)),
    author: authorBucket(mention.authorID, day),
    daily: dailyBucket(day)
  };
  if ((await store.count(buckets.post)) >= 1) {
    return { outcome: 'skipped', reason: 'postRecentlyAnswered' };
  }
  if ((await store.count(buckets.author)) >= limits.authorDailyReplies) {
    return { outcome: 'skipped', reason: 'authorCap' };
  }
  if ((await store.count(buckets.daily)) >= limits.dailyReplies) {
    return { outcome: 'skipped', reason: 'dailyCap' };
  }
  const start = await dependencies.startRead(verdict.postID);
  if (start.outcome === 'refused') return { outcome: 'skipped', reason: 'readRefused' };
  if ((await store.claim(buckets.post, 1)) === false) {
    return { outcome: 'skipped', reason: 'postRecentlyAnswered' };
  }
  if ((await store.claim(buckets.author, limits.authorDailyReplies)) === false) {
    return { outcome: 'skipped', reason: 'authorCap' };
  }
  if ((await store.claim(buckets.daily, limits.dailyReplies)) === false) {
    return { outcome: 'skipped', reason: 'dailyCap' };
  }
  return verdict;
}

/** Posts what each waiting reply is ready to say, and keeps the ones still waiting. */
async function answerPending(
  dependencies: BotTickDependencies,
  pending: PendingReply[],
  report: { replied: number; dropped: number }
): Promise<PendingReply[]> {
  const kept: PendingReply[] = [];
  for (const entry of pending) {
    const result = await dependencies.getResult(entry.postID);
    const step = getPendingStep(
      entry,
      result,
      dependencies.getAnswerURL(entry.postID),
      dependencies.now
    );
    if (step.outcome === 'wait') {
      kept.push(entry);
      continue;
    }
    if (step.outcome === 'drop' || step.text.length > botConfig.replyLimit) {
      dependencies.log(`Reply bot dropped mention ${entry.mentionID} about post ${entry.postID}`);
      report.dropped += 1;
      continue;
    }
    // Claimed before posting: a reply that X took but answered badly is never posted twice.
    if ((await dependencies.store.claim(replyBucket(entry.mentionID), 1)) === false) {
      report.dropped += 1;
      continue;
    }
    try {
      await dependencies.client.postReply({ text: step.text, inReplyToID: entry.mentionID });
      dependencies.log(`Reply bot answered mention ${entry.mentionID} about post ${entry.postID}`);
      report.replied += 1;
    } catch (error) {
      console.error(
        `The bot could not answer mention ${entry.mentionID}: ${normalizeError(error)}`
      );
      report.dropped += 1;
    }
  }
  return kept;
}

/**
 * One run of the reply bot: reads new mentions, starts a public read for each one the abuse
 * rules let through, then answers the mentions whose reads are done. One tick per minute at
 * most, so two overlapping cron calls never answer twice.
 */
export async function runBotTick(dependencies: BotTickDependencies): Promise<BotTickReport> {
  const { store, now } = dependencies;
  const minute = new Date(now).toISOString().slice(0, 16);
  if ((await store.claim(tickBucket(minute), 1)) === false) return { outcome: 'busy' };
  const sinceID = zodSinceID.parse(await store.get<unknown>(sinceIDKey));
  const { mentions, newestID } = await getNewMentions(
    dependencies,
    sinceID,
    null,
    botConfig.mentionPages
  );
  // The schema's fallback list is shared between calls, so it is copied before it grows.
  const pending = [...zodPendingReplies.parse(await store.get<unknown>(pendingKey))];
  const report: BotTickCounts = {
    mentionCount: mentions.length,
    accepted: 0,
    skipped: {},
    replied: 0,
    dropped: 0
  };
  // Oldest first, so the earliest ask takes the last slot of a cap.
  for (const mention of [...mentions].reverse()) {
    const verdict = await acceptMention(dependencies, mention);
    if (verdict.outcome === 'skipped') {
      // Logged per mention: a skip is silent on X, and its ID is what someone asks about.
      dependencies.log(
        `Reply bot skipped mention ${mention.mentionID} by ${mention.authorID}: ${verdict.reason}`
      );
      const count = report.skipped[verdict.reason];
      report.skipped[verdict.reason] = (count !== undefined ? count : 0) + 1;
      continue;
    }
    dependencies.log(
      `Reply bot accepted mention ${mention.mentionID}, reading post ${verdict.postID}`
    );
    report.accepted += 1;
    pending.push({
      mentionID: mention.mentionID,
      postID: verdict.postID,
      authorID: mention.authorID,
      at: new Date(now).toISOString()
    });
  }
  if (newestID !== null) await store.write(sinceIDKey, newestID);
  const kept = await answerPending(dependencies, pending, report);
  await store.write(pendingKey, kept);
  return { outcome: 'ticked', ...report };
}
