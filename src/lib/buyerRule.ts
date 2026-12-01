import type { Judgement, PromoterCheck } from '../types';
import { JUDGE_CONFIG } from './lurkaConfig';

/** A likely buyer: worth the paid promoter check. */
export function checkIsPromoterCandidate(judgement: Judgement): boolean {
  return isPerson(judgement) === true && judgement.buyerScore >= JUDGE_CONFIG.candidateThreshold;
}

/**
 * A buyer: a person, potentialBuyer at or above the buyer threshold, and not set aside as a
 * promoter.
 */
export function checkIsBuyer(judgement: Judgement, promoter: PromoterCheck): boolean {
  return (
    isPerson(judgement) === true &&
    judgement.buyerScore >= JUDGE_CONFIG.buyerThreshold &&
    promoter.isSetAside === false
  );
}

/** A company's own account engages, but it is never a person who buys. */
function isPerson(judgement: Judgement): boolean {
  return judgement.role !== 'company';
}
