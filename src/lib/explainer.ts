import type { EngagementKind, ExplainerPerson, ExplainerVerdict, PostSummary } from '../types';
import { getSeededRandom, getStringSeed } from './pixelArt';
import { getPlatform } from './platform';

/** People the explainer walks through Jev in one round. */
export const EXPLAINER_ROUND_SIZE = 9;

/** Where the buyers fall in a round of nine: early, middle and late, so the counter climbs throughout. */
const BUYER_PLACES = [[1], [1, 5], [1, 4, 7]];

/**
 * One round of the explainer for a real answer. The faces are made up; the buyers carry the
 * answer's real paraphrases (never a name), and everyone else is drawn from the answer's real
 * groups in proportion, so the round tells the same story as the numbers.
 */
export function buildExplainerRound(summary: PostSummary): ExplainerPerson[] {
  const random = getSeededRandom(getStringSeed(summary.post.postID));
  const { breakdown, counts, previews } = summary;
  const buyerCount = previews.length > 0 ? Math.min(3, breakdown.couldBuy, previews.length) : 0;
  const buyerPlaces = BUYER_PLACES[buyerCount - 1];
  const places = buyerPlaces !== undefined ? buyerPlaces : [];
  const groups: [ExplainerVerdict, number][] = [
    ['creator', breakdown.creators],
    ['engineer', breakdown.engineers],
    ['bot or promoter', breakdown.botsAndPromoters],
    ['other', breakdown.others]
  ];
  const groupTotal = groups.reduce((sum, group) => sum + group[1], 0);
  const engagementTotal = counts.replies + counts.reposts + counts.quotes;
  const pickVerdict = (): ExplainerVerdict => {
    const roll = random() * Math.max(1, groupTotal);
    const found = groups.reduce<{ left: number; verdict: ExplainerVerdict | null }>(
      (state, group) =>
        state.verdict !== null || state.left > group[1]
          ? { left: state.left - group[1], verdict: state.verdict }
          : { left: 0, verdict: group[0] },
      { left: roll, verdict: null }
    );
    return found.verdict === null ? 'other' : found.verdict;
  };
  const isLinkedIn = getPlatform(summary.post.postID) === 'linkedin';
  const pickKind = (): EngagementKind => {
    const roll = random() * Math.max(1, engagementTotal);
    if (roll < counts.replies) return isLinkedIn === true ? 'comment' : 'reply';
    if (roll < counts.replies + counts.quotes) return 'quote';
    return isLinkedIn === true ? 'reaction' : 'repost';
  };
  return Array.from({ length: EXPLAINER_ROUND_SIZE }, (_, index) => {
    const buyerIndex = places.indexOf(index);
    const seed = getStringSeed(`${summary.post.postID}:${index}`);
    const preview = previews[buyerIndex];
    if (preview !== undefined) {
      return {
        seed,
        kind: preview.kind,
        isBuyer: true,
        verdict: 'could buy',
        said: `${preview.role}. ${preview.said}`
      };
    }
    return {
      seed,
      kind: pickKind(),
      isBuyer: false,
      verdict: pickVerdict(),
      said: 'Not who they sell to.'
    };
  });
}

/** The explainer's round before any post is checked here: a made-up launch post, nobody real. */
export const EXAMPLE_SUMMARY: PostSummary = {
  post: {
    postID: 'example',
    text: 'We just launched. Here is what it does and who it is for.',
    createdAt: '2026-11-02T12:00:00.000Z',
    viewCount: 24000,
    replyCount: 64,
    repostCount: 38,
    quoteCount: 18,
    authorHandle: 'yourhandle',
    authorName: 'You',
    authorImageURL: ''
  },
  counts: { reposts: 38, replies: 64, quotes: 18, engaged: 120, people: 120 },
  breakdown: { couldBuy: 18, creators: 41, engineers: 27, botsAndPromoters: 9, others: 25 },
  previews: [
    { role: 'RevOps lead', kind: 'reply', said: 'Asked whether it works with their CRM' },
    { role: 'Head of Sales', kind: 'quote', said: 'Said the team needs this for outbound' },
    { role: 'CEO at a SaaS company', kind: 'reply', said: 'Asked about pricing for a small team' }
  ],
  sellsTo: 'Tools for sales teams',
  judgedAt: '2026-11-02T12:00:00.000Z'
};
