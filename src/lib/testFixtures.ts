import type { Engagement, JudgedPerson, PostSummary, SourcePost, WrittenPost } from '../types';
import { parseWrittenPost, parseXPost, parseXUser } from './xParsing';

/** Sample people for tests: every handle is made up. */
export function buildRawUser(handle: string, extra: Record<string, unknown> = {}) {
  return {
    user_id: `id-${handle}`,
    handle,
    name: `${handle} Sample`,
    bio: '',
    followers_count: 100,
    ...extra
  };
}

export function buildUser(handle: string, extra: Record<string, unknown> = {}) {
  return parseXUser(buildRawUser(handle, extra));
}

export const SAMPLE_POST: SourcePost = parseXPost({
  tweet_id: '100',
  text: 'We launched',
  created_at: '2026-11-20T16:00:00.000Z',
  retweet_count: 2,
  reply_count: 3,
  quote_count: 2,
  view_count: 1000,
  author: buildRawUser('launcher')
});

export function buildWritten(
  handle: string,
  postID: string,
  createdAt: string,
  extra: Record<string, unknown> = {}
): WrittenPost {
  return parseWrittenPost({
    tweet_id: postID,
    text: `Text from ${handle}`,
    created_at: createdAt,
    author: buildRawUser(handle),
    ...extra
  });
}

export function buildPerson(handle: string, overrides: Partial<JudgedPerson> = {}): JudgedPerson {
  const engagements: Engagement[] = [
    {
      kind: 'reply',
      postID: `r-${handle}`,
      text: 'How does it price?',
      at: '2026-11-21T10:00:00.000Z'
    }
  ];
  return {
    handle,
    name: `${handle} Sample`,
    bio: '',
    title: 'RevOps lead',
    company: null,
    website: '',
    profileImageURL: '',
    followersCount: 100,
    engagements,
    judgement: { role: 'gtm', roleConfidence: 0.9, buyerScore: 0.9, genuineInterest: 0.8 },
    promoter: {
      wasChecked: true,
      isSetAside: false,
      reason: '',
      originalPostCount: 10,
      repostCount: 2,
      launchesBoostedThisWeek: 0
    },
    isBuyer: true,
    email: '',
    emailStatus: 'notLooked',
    phone: '',
    phoneStatus: 'notLooked',
    ...overrides
  };
}

/** A finished public answer: `couldBuy` buyers among `engaged` people, on one sample post. */
export function buildPostSummary(couldBuy: number, engaged: number): PostSummary {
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

/** The item at `index`, failing the test at once when there is none. */
export function getAt<Item>(items: readonly Item[], index: number): Item {
  const item = items[index];
  if (item === undefined) throw new Error(`Expected an item at ${index}, found ${items.length}.`);
  return item;
}
