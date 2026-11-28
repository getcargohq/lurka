import { describe, expect, it } from 'vitest';
import { checkIsBuyer, checkIsPromoterCandidate } from './buyerRule';
import { buildPerson } from './testFixtures';

describe('a company account', () => {
  const { judgement, promoter } = buildPerson('acme_hq');
  const company = { ...judgement, role: 'company' as const, buyerScore: 0.95 };

  it('is never a buyer, however high it scores', () => {
    expect(checkIsBuyer(company, promoter)).toBe(false);
  });

  it('is not worth the paid promoter check', () => {
    expect(checkIsPromoterCandidate(company)).toBe(false);
  });
});
