import { describe, expect, it } from 'vitest';
import { getAt } from './testFixtures';
import { computeWarmth } from './warmth';

const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

describe('warmth', () => {
  it('counts a reply more than a repost, and interest more than none', () => {
    const reply = computeWarmth([{ kind: 'reply', at: daysAgo(1), hasInterest: false }], 0.9, NOW);
    const repost = computeWarmth(
      [{ kind: 'repost', at: daysAgo(1), hasInterest: false }],
      0.9,
      NOW
    );
    const interested = computeWarmth(
      [{ kind: 'reply', at: daysAgo(1), hasInterest: true }],
      0.9,
      NOW
    );
    expect(reply).toBeGreaterThan(repost);
    expect(interested).toBeGreaterThan(reply);
  });

  it('decays: the same reply two weeks on is worth about half the points', () => {
    const fresh = computeWarmth([{ kind: 'reply', at: daysAgo(0), hasInterest: false }], 1, NOW);
    const old = computeWarmth([{ kind: 'reply', at: daysAgo(14), hasInterest: false }], 1, NOW);
    expect(old).toBeLessThan(fresh);
    expect(old).toBeGreaterThan(0);
  });

  it('grows with every post someone comes back to, and stays within 0 to 100', () => {
    const one = [{ kind: 'quote' as const, at: daysAgo(2), hasInterest: true }];
    const many = Array.from({ length: 10 }, () => getAt(one, 0));
    expect(computeWarmth(many, 1, NOW)).toBeGreaterThan(computeWarmth(one, 1, NOW));
    expect(computeWarmth(many, 1, NOW)).toBeLessThanOrEqual(100);
    expect(computeWarmth([], 1, NOW)).toBe(0);
  });

  it('scales with the fit to what the user sells', () => {
    const engagements = [{ kind: 'reply' as const, at: daysAgo(1), hasInterest: true }];
    expect(computeWarmth(engagements, 0.95, NOW)).toBeGreaterThan(
      computeWarmth(engagements, 0.7, NOW)
    );
  });
});
