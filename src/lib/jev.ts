import { z } from 'zod';
import type { Engager, Judgement } from '../types';
import { getWrittenTexts } from './engagement';
import { findRoleByOption, roleDefinitions } from './roles';

/** What buyers are sorted for when nothing better is known about the author. */
export const genericICP = 'a B2B software product';

export type JevQuestion =
  | {
      type: 'choice';
      id: string;
      instructions: string;
      options: { option: string; description: string }[];
    }
  | {
      type: 'noul';
      id: string;
      instructions: string;
      trueCriteria?: string;
      falseCriteria?: string;
    }
  | {
      type: 'score';
      id: string;
      instructions: string;
      levels: string[];
    };

/** The three questions, as tested through the CLI on 2026-11-27. */
export function buildJudgeQuestions(sellsToText: string): JevQuestion[] {
  const sellsTo = sellsToText.trim() !== '' ? sellsToText.trim() : genericICP;
  return [
    {
      type: 'choice',
      id: 'role',
      instructions: 'Which best describes this X account, from its bio, name and what it wrote?',
      options: roleDefinitions.map((definition) => ({
        option: definition.option,
        description: definition.description
      }))
    },
    {
      type: 'noul',
      id: 'potentialBuyer',
      instructions: `Could this person plausibly buy, or push their company to buy, ${sellsTo}?`,
      trueCriteria: 'They work at or run a B2B company or agency matching it.',
      falseCriteria: 'Creator, bot, crypto, student, or no company in sight.'
    },
    {
      type: 'noul',
      id: 'genuineInterest',
      instructions:
        'Does what they wrote show genuine interest in the product itself, such as a question, a use case or a specific comment?',
      trueCriteria: 'A specific question, use case, or substantive opinion about the product.',
      falseCriteria: 'Generic praise, emoji, hype, self-promotion, or nothing written.'
    }
  ];
}

const engagementWords = { repost: 'reposted', reply: 'replied', quote: 'quoted' } as const;

/** The state Jev reads: the profile, how they engaged, what they wrote and what the post is. */
export function buildJudgeState(engager: Engager, postDescription: string) {
  const { user } = engager;
  const kinds = engager.engagements.map((engagement) => engagementWords[engagement.kind]);
  return {
    handle: user.handle,
    name: user.name,
    bio: user.bio,
    location: user.location,
    website: user.website,
    followers_count: user.followersCount,
    following_count: user.followingCount,
    tweet_count: user.postCount,
    verified: user.isVerified,
    account_created_at: user.createdAt,
    how_they_engaged: kinds.filter((kind, index) => kinds.indexOf(kind) === index).join(', '),
    what_they_wrote: getWrittenTexts(engager.engagements),
    post: postDescription
  };
}

/** A one-line description of the post, with the author's bio for what they sell. */
export function describePost(authorHandle: string, authorBio: string, text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  const short = oneLine.length > 400 ? `${oneLine.slice(0, 397)}...` : oneLine;
  const bio = authorBio.trim() !== '' ? ` (${authorBio.replace(/\s+/g, ' ').trim()})` : '';
  return `A post on X by @${authorHandle}${bio}: ${short}`;
}

const zodProbability = z
  .number()
  .catch(0)
  .transform((value) => Math.min(1, Math.max(0, value)));
const zodNoul = z.object({ noul: zodProbability }).catch({ noul: 0 });

const zodJudgeAnswers = z.object({
  role: z
    .object({ choice: z.string().catch(''), confidence: zodProbability })
    .catch({ choice: '', confidence: 0 }),
  potentialBuyer: zodNoul,
  genuineInterest: zodNoul
});

/** The yes probability of a yes/no answer, `{ noul: <probability> }`. */
export function parseYesProbability(answer: unknown): number {
  return zodNoul.parse(answer).noul;
}

/**
 * Jev's `{ answers: { role, potentialBuyer, genuineInterest } }`, read into a judgement. A
 * missing or unknown role counts as unrelated, never as a buyer role.
 */
export function parseJudgement(output: unknown): Judgement {
  const { answers } = z
    .object({ answers: zodJudgeAnswers.catch(zodJudgeAnswers.parse({})) })
    .catch({ answers: zodJudgeAnswers.parse({}) })
    .parse(output);
  const role = findRoleByOption(answers.role.choice);
  return {
    role: role !== null ? role : 'unrelated',
    roleConfidence: answers.role.confidence,
    buyerScore: answers.potentialBuyer.noul,
    genuineInterest: answers.genuineInterest.noul
  };
}

/** Whether Jev answered at all: an empty answer is retried rather than read as "no". */
export function checkHasAnswers(output: unknown): boolean {
  return z.object({ answers: z.record(z.string(), z.unknown()) }).safeParse(output).success;
}
