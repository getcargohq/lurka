import { describe, expect, it } from 'vitest';
import type { Breakdown } from '../types';
import { buildCrowd } from './crowd';

function buildBreakdown(couldBuy: number, botsAndPromoters: number, others: number): Breakdown {
  return { couldBuy, creators: 0, engineers: 0, botsAndPromoters, others };
}

function getPlaces(dots: string[], kind: string): number[] {
  return dots.flatMap((dot, index) => (dot === kind ? [index] : []));
}

describe('buildCrowd', () => {
  it('scales each kind to the dots', () => {
    const dots = buildCrowd(buildBreakdown(30, 12, 78), 1, 120);
    expect(getPlaces(dots, 'buyer')).toHaveLength(30);
    expect(getPlaces(dots, 'setAside')).toHaveLength(12);
  });

  it('keeps a pink dot pink as more buyers are found', () => {
    const before = getPlaces(buildCrowd(buildBreakdown(10, 4, 106), 1, 120), 'buyer');
    const after = getPlaces(buildCrowd(buildBreakdown(16, 5, 99), 1, 120), 'buyer');
    expect(after).toEqual(expect.arrayContaining(before));
  });

  it('keeps read dots as they were while more of the post is read', () => {
    const breakdown = buildBreakdown(20, 5, 95);
    const half = buildCrowd(breakdown, 0.5, 120);
    const full = buildCrowd(breakdown, 1, 120);
    expect(full.slice(0, 60)).toEqual(half.slice(0, 60));
    expect(half.slice(60).every((dot) => dot === 'unread')).toBe(true);
  });

  it('never lines buyers up in one column', () => {
    const columns = new Set(
      getPlaces(buildCrowd(buildBreakdown(20, 0, 100), 1, 120), 'buyer').map((place) => place % 20)
    );
    expect(columns.size).toBeGreaterThan(8);
  });
});
