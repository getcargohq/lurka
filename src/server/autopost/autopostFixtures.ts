import type { AutopostLimits, LaunchCandidate } from '../../types';

/** Tests only: 2026-11-28 at 16:00 UTC, after the default discover and post hours. */
export const AUTOPOST_NOW = Date.parse('2026-11-28T16:00:00.000Z');

export const AUTOPOST_LIMITS: AutopostLimits = {
  dailyReads: 5,
  dailyPosts: 3,
  discoverHourUTC: 14,
  postHourUTC: 16,
  digestHourUTC: 9,
  isDigestEnabled: false
};

/** A launch posted 30 hours before `autopostNow`, by an established account, well engaged. */
export function buildLaunch(overrides: Partial<LaunchCandidate> = {}): LaunchCandidate {
  return {
    postID: '2000',
    text: 'We just launched our new pricing page on Product Hunt.',
    createdAt: '2026-11-27T10:00:00.000Z',
    replyCount: 40,
    repostCount: 30,
    quoteCount: 5,
    likeCount: 400,
    cashtagCount: 0,
    hashtagCount: 1,
    mentionCount: 0,
    mentionedHandles: [],
    author: {
      userID: '70',
      handle: 'acme',
      description: 'We build pricing tools for teams.',
      createdAt: '2022-01-01T00:00:00.000Z',
      followersCount: 4000,
      followingCount: 300
    },
    ...overrides
  };
}
