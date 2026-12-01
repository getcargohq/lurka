import { BOT_CONFIG } from '../../lib/lurkaConfig';
import { parsePostID } from '../../lib/postURL';
import type { BotAccount, BotLimits, BotMention, MentionVerdict } from '../../types';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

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
  if (Number.isFinite(age) === false || age > BOT_CONFIG.mentionLifetimeMilliseconds) {
    return { outcome: 'skipped', reason: 'tooOld' };
  }
  if (mention.author === null) return { outcome: 'skipped', reason: 'unknownAuthor' };
  const accountAge = now - new Date(mention.author.createdAt).getTime();
  if (
    Number.isFinite(accountAge) === false ||
    accountAge < limits.minAccountAgeDays * DAY_MILLISECONDS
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

/**
 * The post a mention asks about: a post link in it, when there is one, since a link is the
 * clearest ask; otherwise the thread's first post, since "who could buy?" under a reply is
 * asked about the launch, not the reply. Null for a mention that replies to nothing.
 */
function getTargetPostID(mention: BotMention): string | null {
  const linked = mention.linkURLs
    .map((url) => parsePostID(url))
    .find((postID) => postID !== null && postID !== mention.mentionID);
  if (linked !== undefined && linked !== null) return linked;
  if (mention.repliedToID === null) return null;
  return mention.conversationID !== '' && mention.conversationID !== mention.mentionID
    ? mention.conversationID
    : mention.repliedToID;
}

/**
 * A reply to the bot, or to someone else's mention of it, would read the bot's own thread. A
 * post linked in the mention is asked about on purpose, wherever the mention sits.
 */
function isBotThread(mention: BotMention, postID: string, account: BotAccount): boolean {
  if (mention.repliedTo === null) return false;
  if (postID !== mention.conversationID && postID !== mention.repliedToID) return false;
  if (mention.repliedTo.authorID === account.userID) return true;
  const handlePattern = new RegExp(`@${account.handle}\\b`, 'i');
  return handlePattern.test(mention.repliedTo.text) === true;
}
