import { describe, expect, it } from 'vitest';
import type { Judgement } from '../types';
import { isBuyer, isBuyerCandidate } from './buyerRule';
import { readJudgement } from './jev';
import { isSetAsideByRule, notSetAside, readPromoterVerdict } from './promoterConfig';

function buildJudgement(buyerScore: number): Judgement {
  return { role: 'founder', roleConfidence: 0.9, buyerScore, genuineInterest: 0.2 };
}

describe('the buyer rule', () => {
  it('counts potentialBuyer at or above 0.7 as a buyer', () => {
    expect(isBuyer(buildJudgement(0.7), notSetAside)).toBe(true);
    expect(isBuyer(buildJudgement(0.95), notSetAside)).toBe(true);
    expect(isBuyer(buildJudgement(0.69), notSetAside)).toBe(false);
  });

  it('never counts someone set aside by the promoter check', () => {
    expect(isBuyer(buildJudgement(0.95), { isSetAside: true, reason: 'promoter' })).toBe(false);
    expect(isBuyerCandidate(buildJudgement(0.95))).toBe(true);
  });
});

describe('reading what Jev answered', () => {
  it('reads the role choice and the yes probabilities', () => {
    expect(
      readJudgement({
        answers: {
          role: { choice: 'B2B founder or exec', confidence: 0.81, probabilities: {} },
          potentialBuyer: { noul: 0.88 },
          genuineInterest: { noul: 0.4 }
        }
      })
    ).toEqual({ role: 'founder', roleConfidence: 0.81, buyerScore: 0.88, genuineInterest: 0.4 });
  });

  it('reads a missing or unknown answer as an unrelated non-buyer', () => {
    expect(readJudgement({ answers: { role: { choice: 'Astronaut' } } })).toEqual({
      role: 'unrelated',
      roleConfidence: 0,
      buyerScore: 0,
      genuineInterest: 0
    });
    expect(readJudgement(null).buyerScore).toBe(0);
  });
});

describe('the promoter rule', () => {
  it('sets aside at 0.5, or at 0.4 for accounts with 20,000 followers or more', () => {
    expect(isSetAsideByRule(0.5, 100)).toBe(true);
    expect(isSetAsideByRule(0.45, 100)).toBe(false);
    expect(isSetAsideByRule(0.4, 20_000)).toBe(true);
    expect(isSetAsideByRule(0.39, 50_000)).toBe(false);
  });

  it('says why someone was set aside', () => {
    expect(
      readPromoterVerdict(
        { answers: { launchPromoter: { noul: 0.9 }, promoCount: { level: '5-9' } } },
        10
      )
    ).toEqual({
      isSetAside: true,
      reason: 'Promotes other companies’ launches, 5-9 of their last 20 posts'
    });
    expect(readPromoterVerdict({ answers: { launchPromoter: { noul: 0.1 } } }, 10)).toEqual(
      notSetAside
    );
  });
});
