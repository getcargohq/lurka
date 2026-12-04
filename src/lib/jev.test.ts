import { describe, expect, it } from 'vitest';
import { checkIsBuyer, checkIsPromoterCandidate } from './buyerRule';
import { buildJudgeQuestions, checkHasAnswers, parseJudgement } from './jev';
import { NOT_CHECKED } from './promoter';
import { getAt } from './testFixtures';

describe('Jev', () => {
  it('reads its answers into a judgement, clamped to 0 to 1', () => {
    expect(
      parseJudgement({
        answers: {
          role: { choice: 'GTM or RevOps', confidence: 0.8 },
          potentialBuyer: { noul: 1.2 },
          genuineInterest: { noul: 0.3 }
        }
      })
    ).toEqual({ role: 'gtm', roleConfidence: 0.8, buyerScore: 1, genuineInterest: 0.3 });
  });

  it('counts an unknown or missing role as unrelated, never as a buyer role', () => {
    expect(parseJudgement({ answers: { role: { choice: 'Astronaut' } } }).role).toBe('unrelated');
    expect(parseJudgement('nonsense').buyerScore).toBe(0);
    expect(checkHasAnswers({ answers: {} })).toBe(true);
    expect(checkHasAnswers({ fallbackErrorMessage: 'x' })).toBe(false);
  });

  it('asks about who the author sells to, or a generic line', () => {
    const buyer = getAt(buildJudgeQuestions('', 'x'), 1);
    expect(buyer.instructions).toContain('a B2B software product');
  });

  it('checks likely buyers from 0.5 and counts buyers from 0.7 unless set aside', () => {
    const judgement = {
      role: 'gtm' as const,
      roleConfidence: 1,
      buyerScore: 0.6,
      genuineInterest: 0
    };
    expect(checkIsPromoterCandidate(judgement)).toBe(true);
    expect(checkIsBuyer(judgement, NOT_CHECKED)).toBe(false);
    const strong = { ...judgement, buyerScore: 0.75 };
    expect(checkIsBuyer(strong, NOT_CHECKED)).toBe(true);
    expect(checkIsBuyer(strong, { ...NOT_CHECKED, isSetAside: true })).toBe(false);
  });
});
