import type { Judgement, PromoterCheck } from '../types';
import { judgeConfig } from './realreachConfig';

/** A company's own account engages, but it is never a person who buys. */
function isPerson(judgement: Judgement): boolean {
  return judgement.role !== 'company';
}

/** A likely buyer: worth the paid promoter check. */
export function checkIsPromoterCandidate(judgement: Judgement): boolean {
  return isPerson(judgement) === true && judgement.buyerScore >= judgeConfig.candidateThreshold;
}

/**
 * A buyer: a person, potentialBuyer at or above the buyer threshold, and not set aside as a
 * promoter.
 */
export function checkIsBuyer(judgement: Judgement, promoter: PromoterCheck): boolean {
  return (
    isPerson(judgement) === true &&
    judgement.buyerScore >= judgeConfig.buyerThreshold &&
    promoter.isSetAside === false
  );
}
