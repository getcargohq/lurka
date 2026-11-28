import type { Breakdown } from '../types';
import { publicConfig } from './realreachConfig';

export type CrowdDot = 'buyer' | 'person' | 'setAside' | 'unread';

/**
 * The crowd: a fixed number of dots standing for everyone who engaged, buyers spread evenly
 * through it so the pink reads as scattered across the crowd, set aside accounts likewise.
 * `readShare` from 0 to 1 leaves the rest as outlines while a post is still read.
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
  const slots = Array.from({ length: size }, (_, index) => index);
  // Walking the dots in a scattered order keeps buyers off straight columns on any grid width.
  const scattered = [...slots].sort((left, right) => getScatterKey(left) - getScatterKey(right));
  const buyers = spread(
    breakdown.couldBuy > 0 ? Math.max(1, scale(breakdown.couldBuy)) : 0,
    scattered
  );
  const setAside = spread(
    scale(breakdown.botsAndPromoters),
    scattered.filter((index) => buyers.includes(index) === false)
  );
  const read = Math.round(Math.min(1, Math.max(0, readShare)) * size);
  return slots.map((index): CrowdDot => {
    if (index >= read) return 'unread';
    if (buyers.includes(index) === true) return 'buyer';
    if (setAside.includes(index) === true) return 'setAside';
    return 'person';
  });
}

/** `count` of the slots, evenly apart. */
function spread(count: number, slots: number[]): number[] {
  const kept = Math.min(count, slots.length);
  return Array.from({ length: kept }, (_, step) => {
    const slot = slots[Math.floor(((step + 0.5) * slots.length) / kept)];
    return slot !== undefined ? slot : -1;
  });
}

/** A fixed shuffle of the dots that lines up with no grid width: an integer hash of the place. */
function getScatterKey(index: number): number {
  const mixed = Math.imul(index + 1, 0x9e3779b1);
  const spread = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca77);
  return (spread ^ (spread >>> 13)) >>> 0;
}
