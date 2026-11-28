import type { PromoterCheck } from '../types';
import type { JevQuestion } from './jev';
import { readYesProbability } from './jev';

/**
 * Everything the promoter check can be tuned by, in one place. Calibrated on 121 real
 * engagers: change the numbers and the questions here, nowhere else.
 */
export const promoterConfig = {
  /** Recent posts read with `x.getUserPosts`. */
  postLimit: 20,
  /** `getUserPosts` hits X's rate limit at about 8 at once. */
  parallelChecks: 2,
  /** Retries when `getUserPosts` answers with a `fallbackErrorMessage` instead of posts. */
  retryCount: 3,
  retryDelayMilliseconds: 2000,
  /** Set aside at or above this launchPromoter probability... */
  threshold: 0.5,
  /** ...or at or above this one, for an account with this many followers or more. */
  largeAccountThreshold: 0.4,
  largeAccountFollowers: 20_000,
  /** Only buyer candidates are checked: it costs one X read and one Jev call each. */
  checksOnlyCandidates: true,
  questionIDs: { launchPromoter: 'launchPromoter', promoCount: 'promoCount' },
  reason: 'Promotes other companies’ launches'
} as const;

export function buildPromoterQuestions(): JevQuestion[] {
  return [
    {
      type: 'noul',
      id: promoterConfig.questionIDs.launchPromoter,
      instructions:
        'Do several of these recent posts promote or hype product launches of different companies that are not the account’s own company?',
      trueCriteria:
        'Three or more recent posts announce, hype or congratulate launches of different third-party products, as a paid or habitual launch promoter would.',
      falseCriteria:
        'Posts are mostly about their own work, company, opinions or life, with at most one or two mentions of other launches.'
    },
    {
      type: 'score',
      id: promoterConfig.questionIDs.promoCount,
      instructions: 'How many of these recent posts promote a third-party product launch?',
      levels: ['0', '1', '2', '3-4', '5-9', '10+']
    }
  ];
}

export const notSetAside: PromoterCheck = { isSetAside: false, reason: '' };

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

/** The level a score answer picked, when it names one. The shape is not yet observed. */
function readLevel(answer: unknown): string {
  const record = asRecord(answer);
  for (const key of ['level', 'score', 'choice']) {
    const value = record[key];
    if (typeof value === 'string' && value !== '') return value;
  }
  return '';
}

/** The rule: launchPromoter >= 0.5, or >= 0.4 with 20,000 followers or more. */
export function isSetAsideByRule(probability: number, followersCount: number): boolean {
  if (probability >= promoterConfig.threshold) return true;
  return (
    probability >= promoterConfig.largeAccountThreshold &&
    followersCount >= promoterConfig.largeAccountFollowers
  );
}

/** The verdict from Jev's answers to the promoter questions. */
export function readPromoterVerdict(output: unknown, followersCount: number): PromoterCheck {
  const answers = asRecord(asRecord(output).answers);
  const probability = readYesProbability(answers, promoterConfig.questionIDs.launchPromoter);
  if (isSetAsideByRule(probability, followersCount) === false) return notSetAside;
  const level = readLevel(answers[promoterConfig.questionIDs.promoCount]);
  const count = level !== '' ? `, ${level} of their last ${promoterConfig.postLimit} posts` : '';
  return { isSetAside: true, reason: `${promoterConfig.reason}${count}` };
}
