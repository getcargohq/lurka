import type { Breakdown } from '../../../types';
import type { Counts, FixturePost } from './fixtures.types';

/** The fixtures. clock, so ages and warmth read the same on every visit. */
export const FIXTURE_NOW = Date.parse('2026-11-27T12:00:00.000Z');

/** Our launch post: the counts and text are the real ones, read on 2026-11-27. */
export const LAUNCH_POST_ID = '2123850834622742627';

/** A tips post where nobody could buy, for the zero state. Made up. */
export const ZERO_POST_ID = '2124466200000000001';

const SELLS_TO = 'GTM tools for B2B sales teams';

function buildPost(
  postID: string,
  createdAt: string,
  text: string,
  counts: Counts,
  breakdown: Breakdown
): FixturePost {
  return {
    card: {
      postID,
      text,
      createdAt,
      viewCount: counts.views,
      replyCount: counts.replies,
      repostCount: counts.reposts,
      quoteCount: counts.quotes,
      authorHandle: 'aureeaubert',
      authorName: 'Aurelien',
      authorImageURL: ''
    },
    breakdown,
    sellsTo: SELLS_TO
  };
}

export const LAUNCH_POST = buildPost(
  LAUNCH_POST_ID,
  '2026-11-20T16:00:00.000Z',
  'Never ship “Hi {first_name}” to 5,000 people again. Introducing Cargo GitHub integration. How it works: 1. An agent opens a pull request 2. Cargo comments what it will change, send and spend 3. Merge stops being the scariest button in GTM',
  { views: 276_632, replies: 109, reposts: 26, quotes: 61 },
  { couldBuy: 20, creators: 43, engineers: 19, botsAndPromoters: 21, others: 18 }
);

/** Every post the signed-in fixture user checked, newest first. Everything but the launch is made up. */
export const FIXTURE_POSTS: FixturePost[] = [
  buildPost(
    '2125180000000000026',
    '2026-11-26T15:10:00.000Z',
    'We spend a day a week fixing outbound by hand. Here is what we replaced it with.',
    { views: 18_400, replies: 14, reposts: 6, quotes: 4 },
    { couldBuy: 9, creators: 6, engineers: 4, botsAndPromoters: 3, others: 2 }
  ),
  buildPost(
    '2124450000000000024',
    '2026-11-24T14:00:00.000Z',
    'Hot take: most GTM stacks are five tools pretending to be one.',
    { views: 42_000, replies: 51, reposts: 22, quotes: 15 },
    { couldBuy: 21, creators: 30, engineers: 14, botsAndPromoters: 12, others: 11 }
  ),
  LAUNCH_POST,
  buildPost(
    '2122700000000000018',
    '2026-11-18T13:30:00.000Z',
    'The 9-step matrix we use to route signals to the right play.',
    { views: 9_100, replies: 11, reposts: 5, quotes: 3 },
    { couldBuy: 6, creators: 6, engineers: 3, botsAndPromoters: 2, others: 2 }
  ),
  buildPost(
    '2121250000000000014',
    '2026-11-14T16:20:00.000Z',
    'We tried to hire a GTM engineer. Here is what the job really is.',
    { views: 22_300, replies: 33, reposts: 14, quotes: 10 },
    { couldBuy: 8, creators: 19, engineers: 17, botsAndPromoters: 7, others: 6 }
  ),
  buildPost(
    '2120160000000000011',
    '2026-11-11T12:00:00.000Z',
    'What 3 deals we won asked us before signing.',
    { views: 6_000, replies: 7, reposts: 3, quotes: 2 },
    { couldBuy: 4, creators: 3, engineers: 2, botsAndPromoters: 2, others: 1 }
  ),
  buildPost(
    '2118350000000000006',
    '2026-11-06T17:45:00.000Z',
    'A thread on why your CRM is lying to you.',
    { views: 12_800, replies: 17, reposts: 8, quotes: 5 },
    { couldBuy: 5, creators: 10, engineers: 6, botsAndPromoters: 5, others: 4 }
  )
];

export const ZERO_POST = buildPost(
  ZERO_POST_ID,
  '2026-11-22T10:00:00.000Z',
  '5 tips for writing cold emails people actually answer.',
  { views: 8_200, replies: 26, reposts: 9, quotes: 6 },
  { couldBuy: 0, creators: 27, engineers: 8, botsAndPromoters: 6, others: 0 }
);

/** A LinkedIn post, for the LinkedIn result page. Made up. */
export const LINKEDIN_POST_ID = 'li-7531920733443121152';

const LINKEDIN_BASE = buildPost(
  LINKEDIN_POST_ID,
  '2026-11-25T09:00:00.000Z',
  'We moved our outbound to one workspace this quarter. Here is what changed for the team.',
  { views: 0, replies: 12, reposts: 48, quotes: 3 },
  { couldBuy: 7, creators: 9, engineers: 6, botsAndPromoters: 0, others: 38 }
);

export const LINKEDIN_POST: FixturePost = {
  ...LINKEDIN_BASE,
  card: { ...LINKEDIN_BASE.card, authorHandle: 'li-jane-example', authorName: 'Jane Example' }
};
