import type { Judgement, PromoterCheck } from '../types';

/** The least potentialBuyer probability that counts as someone who could buy. */
export const buyerThreshold = 0.7;

/** Whether Jev's answer alone makes someone a candidate, before the promoter check. */
export function isBuyerCandidate(judgement: Judgement): boolean {
  return judgement.buyerScore >= buyerThreshold;
}

/** A buyer: potentialBuyer at or above 0.7, and not set aside by the promoter check. */
export function isBuyer(judgement: Judgement, promoter: PromoterCheck): boolean {
  return isBuyerCandidate(judgement) === true && promoter.isSetAside === false;
}
