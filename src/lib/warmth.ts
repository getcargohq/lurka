import type { EngagementKind } from '../types';
import { warmthConfig } from './realreachConfig';

/** One engagement as warmth counts it: what it was, when, and whether it showed interest. */
export type WarmthEngagement = {
  kind: EngagementKind;
  at: string;
  hasInterest: boolean;
};

const dayMilliseconds = 24 * 60 * 60 * 1000;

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
    const ageDays = Number.isNaN(time) === true ? 0 : Math.max(0, (now - time) / dayMilliseconds);
    const decay = 0.5 ** (ageDays / warmthConfig.halfLifeDays);
    const bonus =
      engagement.hasInterest === true && engagement.kind !== 'repost'
        ? 1 + warmthConfig.interestBonus
        : 1;
    return sum + warmthConfig.weights[engagement.kind] * bonus * decay;
  }, 0);
  const fit = warmthConfig.fitFloor + (1 - warmthConfig.fitFloor) * Math.min(1, buyerScore);
  return Math.round(100 * (1 - Math.exp(-points / warmthConfig.scale)) * fit);
}
