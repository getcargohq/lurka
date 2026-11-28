import { describe, expect, it } from 'vitest';
import { buildCredits, countCreditsLeft } from './credits';

describe('credits left', () => {
  it('adds the bought credits to what the plan has left', () => {
    expect(
      countCreditsLeft({
        subscriptionAvailableCreditsCount: 100,
        subscriptionCreditsUsedCount: 40,
        additionalAvailableCreditsCount: 500
      })
    ).toBe(560);
  });

  it('never shows a float rounding tail or a negative number', () => {
    expect(
      countCreditsLeft({
        subscriptionAvailableCreditsCount: 10.1,
        subscriptionCreditsUsedCount: 5.17,
        additionalAvailableCreditsCount: 0
      })
    ).toBe(4.93);
    expect(
      countCreditsLeft({
        subscriptionAvailableCreditsCount: 10,
        subscriptionCreditsUsedCount: 20,
        additionalAvailableCreditsCount: 0
      })
    ).toBe(0);
  });

  it('links to the workspace billing in Cargo', () => {
    const credits = buildCredits(
      {
        subscriptionAvailableCreditsCount: 100,
        subscriptionCreditsUsedCount: 120,
        additionalAvailableCreditsCount: 50,
        resetAt: '2026-11-29T00:00:00.000Z'
      },
      'workspace-1'
    );
    expect(credits).toMatchObject({
      left: 30,
      planRemaining: 0,
      planIncluded: 100,
      additional: 50,
      resetsAt: '2026-11-29T00:00:00.000Z'
    });
    expect(credits.buyURL).toMatch(/\/workspaces\/workspace-1\/settings\/billing$/);
  });
});
