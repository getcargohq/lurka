import type { BotAccount, BotLimits, BotMention, MentionVerdict } from '../types';
import { botConfig } from './lurkaConfig';
import { parsePostID } from './postURL';

const dayMilliseconds = 24 * 60 * 60 * 1000;

/**
 * The post a mention asks about: a post link in it, when there is one, since a link is the
 * clearest ask; otherwise the post it replies to. Null for a mention with neither.
 */
export function getTargetPostID(mention: BotMention): string | null {
  const linked = mention.linkURLs
    .map((url) => parsePostID(url))
    .find((postID) => postID !== null && postID !== mention.mentionID);
  if (linked !== undefined && linked !== null) return linked;
  return mention.repliedToID;
}

/** A reply to the bot, or to someone else's mention of it, would read the bot's own thread. */
function isBotThread(mention: BotMention, postID: string, account: BotAccount): boolean {
  if (mention.repliedTo === null || mention.repliedTo.postID !== postID) return false;
  if (mention.repliedTo.authorID === account.userID) return true;
  const handlePattern = new RegExp(`@${account.handle}\\b`, 'i');
  return handlePattern.test(mention.repliedTo.text) === true;
}

/**
 * The rules that need nothing but the mention: never the bot's own posts, never old mentions,
 * never young or tiny accounts, and only a mention that names a post outside the bot's threads.
 * The caps that need the store are checked after these.
 */
export function checkMention(
  mention: BotMention,
  account: BotAccount,
  limits: BotLimits,
  now: number
): MentionVerdict {
  if (mention.authorID === account.userID) return { outcome: 'skipped', reason: 'ownPost' };
  const age = now - new Date(mention.createdAt).getTime();
  if (Number.isFinite(age) === false || age > botConfig.mentionLifetimeMilliseconds) {
    return { outcome: 'skipped', reason: 'tooOld' };
  }
  if (mention.author === null) return { outcome: 'skipped', reason: 'unknownAuthor' };
  const accountAge = now - new Date(mention.author.createdAt).getTime();
  if (
    Number.isFinite(accountAge) === false ||
    accountAge < limits.minAccountAgeDays * dayMilliseconds
  ) {
    return { outcome: 'skipped', reason: 'youngAccount' };
  }
  if (mention.author.followersCount < limits.minFollowers) {
    return { outcome: 'skipped', reason: 'fewFollowers' };
  }
  const postID = getTargetPostID(mention);
  if (postID === null) return { outcome: 'skipped', reason: 'noTarget' };
  if (isBotThread(mention, postID, account) === true) {
    return { outcome: 'skipped', reason: 'botThread' };
  }
  return { outcome: 'accepted', postID };
}
