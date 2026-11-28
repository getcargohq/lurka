import type { Breakdown } from '../types';
import { publicConfig } from './realreachConfig';

export type CrowdDot = 'buyer' | 'person' | 'setAside' | 'unread';

/**
 * The crowd: a fixed number of dots standing for everyone who engaged, filled in reading order
 * while `readShare` goes from 0 to 1, the rest outlines. Every dot has a fixed rank from a hash
 * of its place: buyers take the lowest ranks and set aside accounts the highest, so a dot that
 * turned pink stays pink as the counts grow, and the pink is scattered on any grid width.
 */
export function buildCrowd(
  breakdown: Breakdown,
  readShare = 1,
  size: number = publicConfig.crowdSize
): CrowdDot[] {
  const total =
    breakdown.couldBuy +
    breakdown.creators +
    breakdown.engineers +
    breakdown.botsAndPromoters +
    breakdown.others;
  const scale = (count: number) => (total > 0 ? Math.round((count / total) * size) : 0);
  const buyerCount = breakdown.couldBuy > 0 ? Math.max(1, scale(breakdown.couldBuy)) : 0;
  const setAsideCount = Math.min(scale(breakdown.botsAndPromoters), size - buyerCount);
  const slots = Array.from({ length: size }, (_, index) => index);
  const ranks = new Map(
    [...slots]
      .sort((left, right) => getScatterKey(left) - getScatterKey(right))
      .map((slot, rank) => [slot, rank])
  );
  const read = Math.round(Math.min(1, Math.max(0, readShare)) * size);
  return slots.map((index): CrowdDot => {
    if (index >= read) return 'unread';
    const rank = ranks.get(index);
    if (rank === undefined) return 'person';
    if (rank < buyerCount) return 'buyer';
    if (rank >= size - setAsideCount) return 'setAside';
    return 'person';
  });
}

/** A fixed shuffle of the dots that lines up with no grid width: an integer hash of the place. */
function getScatterKey(index: number): number {
  const mixed = Math.imul(index + 1, 0x9e3779b1);
  const spread = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca77);
  return (spread ^ (spread >>> 13)) >>> 0;
}
