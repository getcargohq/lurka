import type { WarmthEngagement } from '../types';
import { checkIsSilent } from './engagement';
import { WARMTH_CONFIG } from './lurkaConfig';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/**
 * How warm someone is, from 0 to 100: replies and quotes count more than reposts, interest in
 * the product adds to them, and every engagement halves in weight after `halfLifeDays`. The
 * fit with what the user sells scales the whole. Weights are in warmthConfig.
 */
export function computeWarmth(
  engagements: WarmthEngagement[],
  buyerScore: number,
  now: number
): number {
  const points = engagements.reduce((sum, engagement) => {
    const time = new Date(engagement.at).getTime();
    const ageDays = Number.isNaN(time) === true ? 0 : Math.max(0, (now - time) / DAY_MILLISECONDS);
    const decay = 0.5 ** (ageDays / WARMTH_CONFIG.halfLifeDays);
    const bonus =
      engagement.hasInterest === true && checkIsSilent(engagement.kind) === false
        ? 1 + WARMTH_CONFIG.interestBonus
        : 1;
    return sum + WARMTH_CONFIG.weights[engagement.kind] * bonus * decay;
  }, 0);
  const fit = WARMTH_CONFIG.fitFloor + (1 - WARMTH_CONFIG.fitFloor) * Math.min(1, buyerScore);
  return Math.round(100 * (1 - Math.exp(-points / WARMTH_CONFIG.scale)) * fit);
}
