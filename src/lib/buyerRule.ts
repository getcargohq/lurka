import type { Judgement, PromoterCheck } from '../types';
import { judgeConfig } from './realreachConfig';

/** A likely buyer: worth the paid promoter check. */
export function checkIsPromoterCandidate(judgement: Judgement): boolean {
  return judgement.buyerScore >= judgeConfig.candidateThreshold;
}

/** A buyer: potentialBuyer at or above the buyer threshold, and not set aside as a promoter. */
export function checkIsBuyer(judgement: Judgement, promoter: PromoterCheck): boolean {
  return judgement.buyerScore >= judgeConfig.buyerThreshold && promoter.isSetAside === false;
}
