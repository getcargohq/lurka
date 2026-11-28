import { z } from 'zod';
import type { PromoterCheck, XWrittenPost } from '../types';
import type { JevQuestion } from './jev';
import { parseYesProbability } from './jev';
import { promoterConfig } from './realreachConfig';
import { normalizeHandle } from './xParsing';

export const notChecked: PromoterCheck = {
  wasChecked: false,
  isSetAside: false,
  reason: '',
  originalPostCount: 0,
  repostCount: 0,
  launchesBoostedThisWeek: 0
};

type PromoterCandidate = {
  handle: string;
  bio: string;
  followersCount: number;
};

/** What the check knows from someone's recent posts before Jev reads them. */
export type RecentActivity = {
  originals: XWrittenPost[];
  reposts: XWrittenPost[];
  launchesBoostedThisWeek: number;
};

/**
 * Splits someone's recent posts into what they wrote and what they reposted, and counts the
 * launches by other accounts they reposted or quoted within a week of the post: an account
 * that boosted several launches that week is promoting for a living, whatever it writes.
 */
export function getRecentActivity(
  posts: XWrittenPost[],
  ownHandle: string,
  postCreatedAt: string
): RecentActivity {
  const own = normalizeHandle(ownHandle);
  const postTime = new Date(postCreatedAt).getTime();
  const boostedHandles = posts
    .filter((post) => {
      const time = new Date(post.createdAt).getTime();
      if (Number.isNaN(time) === true || Number.isNaN(postTime) === true) return false;
      return Math.abs(time - postTime) <= promoterConfig.weekMilliseconds;
    })
    .map((post) => getBoostedLaunch(post))
    .filter((handle) => handle !== '' && handle !== own);
  return {
    originals: posts.filter((post) => post.isRepost === false),
    reposts: posts.filter((post) => post.isRepost === true),
    launchesBoostedThisWeek: boostedHandles.filter(
      (handle, index) => boostedHandles.indexOf(handle) === index
    ).length
  };
}

/** The state Jev reads for the check: originals and reposts apart, so reposts cannot hide. */
export function buildPromoterState(person: PromoterCandidate, activity: RecentActivity) {
  const total = activity.originals.length + activity.reposts.length;
  return {
    handle: person.handle,
    bio: person.bio,
    followers_count: person.followersCount,
    original_posts: activity.originals
      .filter((post) => post.text !== '')
      .map((post) => ({ date: post.createdAt.slice(0, 10), text: post.text.slice(0, 280) })),
    reposts: activity.reposts.map((post) => ({
      date: post.createdAt.slice(0, 10),
      author: post.repostedHandle,
      text: post.repostedText.slice(0, 280)
    })),
    repost_share: total > 0 ? Math.round((activity.reposts.length / total) * 100) / 100 : 0,
    launches_by_others_boosted_this_week: activity.launchesBoostedThisWeek
  };
}

export function buildPromoterQuestions(): JevQuestion[] {
  return [
    {
      type: 'noul',
      id: 'launchPromoter',
      instructions:
        'Do several of these recent posts or reposts promote or hype product launches of different companies that are not the account’s own company?',
      trueCriteria:
        'Three or more recent posts or reposts announce, hype or congratulate launches of different third-party products, as a paid or habitual launch promoter would.',
      falseCriteria:
        'Posts are mostly about their own work, company, opinions or life, with at most one or two mentions of other launches.'
    },
    {
      type: 'score',
      id: 'promoCount',
      instructions:
        'How many of these recent posts and reposts promote a third-party product launch?',
      levels: ['0', '1', '2', '3-4', '5-9', '10+']
    }
  ];
}

const zodPromoterOutput = z
  .object({
    answers: z
      .object({
        launchPromoter: z.unknown(),
        promoCount: z
          .object({
            score: z.number().catch(-1),
            legend: z.record(z.string(), z.string()).catch({})
          })
          .catch({ score: -1, legend: {} })
      })
      .catch({ launchPromoter: undefined, promoCount: { score: -1, legend: {} } })
  })
  .catch({ answers: { launchPromoter: undefined, promoCount: { score: -1, legend: {} } } });

/**
 * The verdict: set aside at launchPromoter 0.5 or more, at 0.4 or more for a large account, or
 * after boosting several launches by others the week of the post. Thresholds in promoterConfig.
 */
export function decidePromoter(
  output: unknown,
  followersCount: number,
  activity: RecentActivity
): PromoterCheck {
  const { answers } = zodPromoterOutput.parse(output);
  const probability = parseYesProbability(answers.launchPromoter);
  const counts = {
    wasChecked: true,
    originalPostCount: activity.originals.length,
    repostCount: activity.reposts.length,
    launchesBoostedThisWeek: activity.launchesBoostedThisWeek
  };
  if (activity.launchesBoostedThisWeek >= promoterConfig.weeklyLaunchesThreshold) {
    return {
      ...counts,
      isSetAside: true,
      reason: `Promoted ${activity.launchesBoostedThisWeek} different launches this week`
    };
  }
  const isLarge = followersCount >= promoterConfig.largeAccountFollowers;
  const isPromoter =
    probability >= promoterConfig.threshold ||
    (isLarge === true && probability >= promoterConfig.largeAccountThreshold);
  if (isPromoter === false) return { ...counts, isSetAside: false, reason: '' };
  const level = answers.promoCount.legend[String(Math.round(answers.promoCount.score))];
  const share =
    level !== undefined && level !== '0'
      ? `, ${level} of their last ${counts.originalPostCount + counts.repostCount} posts`
      : '';
  return { ...counts, isSetAside: true, reason: `Promotes other companies’ launches${share}` };
}

/** The handle whose launch a repost or quote boosts, or empty when it is not a launch. */
function getBoostedLaunch(post: XWrittenPost): string {
  if (post.isRepost === true && promoterConfig.launchPattern.test(post.repostedText) === true) {
    return normalizeHandle(post.repostedHandle);
  }
  if (post.quotedPostID !== '' && promoterConfig.launchPattern.test(post.quotedText) === true) {
    return normalizeHandle(post.quotedHandle);
  }
  return '';
}
