import type { Engagement, JudgedPerson, XPost, XWrittenPost } from '../types';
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

export const samplePost: XPost = parseXPost({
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
): XWrittenPost {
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
