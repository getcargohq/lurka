import type { Engager, Judgement } from '../types';
import { findRoleByOption, roleDefinitions } from './roles';

/** What buyers are judged for when nothing better is known about the author. */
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
      trueCriteria: string;
      falseCriteria: string;
    }
  | {
      type: 'score';
      id: string;
      instructions: string;
      levels: string[];
    };

export const questionIDs = {
  role: 'role',
  potentialBuyer: 'potentialBuyer',
  genuineInterest: 'genuineInterest'
} as const;

/** The three questions, as tested through the CLI on 2026-11-27. */
export function buildJudgeQuestions(sellsToText: string): JevQuestion[] {
  const sellsTo = sellsToText.trim() !== '' ? sellsToText.trim() : genericICP;
  return [
    {
      type: 'choice',
      id: questionIDs.role,
      instructions: 'Which best describes this X account, from its bio, name and what it wrote?',
      options: roleDefinitions.map((definition) => ({
        option: definition.option,
        description: definition.description
      }))
    },
    {
      type: 'noul',
      id: questionIDs.potentialBuyer,
      instructions: `Could this person plausibly buy, or push their company to buy, ${sellsTo}?`,
      trueCriteria: 'They work at or run a B2B company or agency matching it.',
      falseCriteria: 'Creator, bot, crypto, student, or no company in sight.'
    },
    {
      type: 'noul',
      id: questionIDs.genuineInterest,
      instructions:
        'Does what they wrote show genuine interest in the product itself, such as a question, a use case or a specific comment?',
      trueCriteria: 'A question, a use case or a specific comment about the product.',
      falseCriteria: 'Generic praise, an emoji, self-promotion, or nothing written.'
    }
  ];
}

const engagementWords = { repost: 'reposted', reply: 'replied', quote: 'quoted' } as const;

/** The state Jev reads: the profile, how they engaged, what they wrote and what the post is. */
export function buildJudgeState(
  engager: Engager,
  postDescription: string
): Record<string, unknown> {
  const { user } = engager;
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
    how_they_engaged: engager.engagements.map((kind) => engagementWords[kind]).join(', '),
    what_they_wrote: engager.texts.slice(0, 3),
    post: postDescription
  };
}

/** A one-line description of the post for the state. */
export function describePost(authorHandle: string, text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  const short = oneLine.length > 280 ? `${oneLine.slice(0, 277)}...` : oneLine;
  return `A post by @${authorHandle}: ${short}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function readProbability(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) === true
    ? Math.min(1, Math.max(0, value))
    : 0;
}

/** A yes/no answer is `{ noul: <probability of yes> }`. */
export function readYesProbability(answers: Record<string, unknown>, id: string): number {
  return readProbability(asRecord(answers[id]).noul);
}

/**
 * Jev's output `{ answers: { role: { choice, confidence, probabilities }, potentialBuyer:
 * { noul }, genuineInterest: { noul } } }`, read into a judgement. A missing or unknown role
 * counts as unrelated, never as a buyer role.
 */
export function readJudgement(output: unknown): Judgement {
  const answers = asRecord(asRecord(output).answers);
  const roleAnswer = asRecord(answers[questionIDs.role]);
  const choice = typeof roleAnswer.choice === 'string' ? roleAnswer.choice : '';
  const role = findRoleByOption(choice);
  return {
    role: role !== null ? role : 'unrelated',
    roleConfidence: readProbability(roleAnswer.confidence),
    buyerScore: readYesProbability(answers, questionIDs.potentialBuyer),
    genuineInterest: readYesProbability(answers, questionIDs.genuineInterest)
  };
}
