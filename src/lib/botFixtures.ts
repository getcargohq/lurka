import type { BotAccount, BotLimits, BotMention, PostSummary } from '../types';

/** Tests only: the bot account and limits the reply bot runs with by default. */
export const botAccount: BotAccount = { userID: '900', handle: 'lurka' };

export const botLimits: BotLimits = {
  dailyReplies: 150,
  authorDailyReplies: 3,
  minAccountAgeDays: 30,
  minFollowers: 20
};

/** Tests only: 2026-11-28 at 15:00 UTC. */
export const botNow = Date.parse('2026-11-28T15:00:00.000Z');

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

export function buildBotSummary(couldBuy: number, engaged: number): PostSummary {
  return {
    post: {
      postID: '1000',
      text: 'We just shipped our new pricing page.',
      createdAt: '2026-11-28T10:00:00.000Z',
      viewCount: 12_000,
      replyCount: 10,
      repostCount: 10,
      quoteCount: 2,
      authorHandle: 'acme',
      authorName: 'Acme',
      authorImageURL: ''
    },
    counts: { reposts: 10, replies: 10, quotes: 2, engaged, people: engaged },
    breakdown: {
      couldBuy,
      creators: engaged - couldBuy,
      engineers: 0,
      botsAndPromoters: 0,
      others: 0
    },
    previews: [],
    sellsTo: 'GTM tools',
    judgedAt: '2026-11-28T14:00:00.000Z'
  };
}
