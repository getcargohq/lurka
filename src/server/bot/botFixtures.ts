import type { BotAccount, BotLimits, BotMention } from '../../types';

/** Tests only: the bot account and limits the reply bot runs with by default. */
export const BOT_ACCOUNT: BotAccount = { userID: '900', handle: 'lurka' };

export const BOT_LIMITS: BotLimits = {
  dailyReplies: 150,
  authorDailyReplies: 3,
  minAccountAgeDays: 30,
  minFollowers: 20
};

/** Tests only: 2026-11-28 at 15:00 UTC. */
export const BOT_NOW = Date.parse('2026-11-28T15:00:00.000Z');

/** A mention a minute old, replying to post 1000 by an established account. */
export function buildMention(overrides: Partial<BotMention> = {}): BotMention {
  const mention = {
    mentionID: '5001',
    text: '@lurka who could buy?',
    authorID: '42',
    createdAt: '2026-11-28T14:59:00.000Z',
    repliedToID: '1000',
    repliedTo: { postID: '1000', authorID: '7', text: 'We just shipped our new pricing page.' },
    linkURLs: [],
    author: { userID: '42', createdAt: '2024-01-01T00:00:00.000Z', followersCount: 300 },
    conversationID: '',
    ...overrides
  };
  // A reply's thread starts at the post it replies to, unless a test says otherwise.
  const conversationID =
    mention.conversationID !== undefined && mention.conversationID !== ''
      ? mention.conversationID
      : mention.repliedToID !== null && mention.repliedToID !== undefined
        ? mention.repliedToID
        : mention.mentionID;
  return { ...mention, conversationID } as BotMention;
}
