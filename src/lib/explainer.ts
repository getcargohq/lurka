import type { EngagementKind, ExplainerPerson, ExplainerVerdict, PostSummary } from '@/types';
import { getSeededRandom, getStringSeed } from './pixelArt';

/** People the explainer walks through Jev in one round. */
export const explainerRoundSize = 9;

/** Where the buyers fall in a round of nine: early, middle and late, so the counter climbs throughout. */
const buyerPlaces = [[1], [1, 5], [1, 4, 7]];

/**
 * One round of the explainer for a real answer. The faces are made up; the buyers carry the
 * answer's real paraphrases (never a name), and everyone else is drawn from the answer's real
 * groups in proportion, so the round tells the same story as the numbers.
 */
export function buildExplainerRound(summary: PostSummary): ExplainerPerson[] {
  const random = getSeededRandom(getStringSeed(summary.post.postID));
  const { breakdown, counts, previews } = summary;
  const buyerCount = previews.length > 0 ? Math.min(3, breakdown.couldBuy, previews.length) : 0;
  const places = buyerCount > 0 ? buyerPlaces[buyerCount - 1] : [];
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
  const pickKind = (): EngagementKind => {
    const roll = random() * Math.max(1, engagementTotal);
    if (roll < counts.replies) return 'reply';
    if (roll < counts.replies + counts.quotes) return 'quote';
    return 'repost';
  };
  return Array.from({ length: explainerRoundSize }, (_, index) => {
    const buyerIndex = places.indexOf(index);
    const seed = getStringSeed(`${summary.post.postID}:${index}`);
    if (buyerIndex >= 0) {
      const preview = previews[buyerIndex % previews.length];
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
