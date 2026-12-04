import type { Engager, JevQuestion, Judgement, Platform, SourcePost } from '../types';
import { getWrittenTexts } from './engagement';
import { getHandlePlatform, getPlatformName, getPostPlatform } from './platform';
import { findRoleByOption, ROLE_DEFINITIONS } from './roles';
import { zodAnyAnswers, zodJudgeOutput, zodNoul } from './validators';

/** What buyers are sorted for when nothing better is known about the author. */
export const GENERIC_ICP = 'a B2B software product';

/** The three questions, as tested through the CLI on 2026-11-27. */
export function buildJudgeQuestions(sellsToText: string, platform: Platform = 'x'): JevQuestion[] {
  const sellsTo = sellsToText.trim() !== '' ? sellsToText.trim() : GENERIC_ICP;
  return [
    {
      type: 'choice',
      id: 'role',
      instructions:
        platform === 'linkedin'
          ? 'Which best describes this LinkedIn member, from their headline, name and what they wrote?'
          : 'Which best describes this X account, from its bio, name and what it wrote?',
      options: ROLE_DEFINITIONS.map((definition) => ({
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

const ENGAGEMENT_WORDS = {
  repost: 'reposted',
  reply: 'replied',
  quote: 'quoted',
  reaction: 'reacted',
  comment: 'commented'
} as const;

/**
 * The state Jev reads: the profile, how they engaged, what they wrote and what the post is.
 * LinkedIn gives a name and a headline only, so a LinkedIn member's state leaves out the X
 * counts rather than showing zeros Jev would read as an empty account.
 */
export function buildJudgeState(engager: Engager, postDescription: string) {
  const { user } = engager;
  const kinds = engager.engagements.map((engagement) => ENGAGEMENT_WORDS[engagement.kind]);
  const howTheyEngaged = kinds.filter((kind, index) => kinds.indexOf(kind) === index).join(', ');
  if (getHandlePlatform(user.handle) === 'linkedin') {
    return {
      name: user.name,
      headline: user.bio,
      how_they_engaged: howTheyEngaged,
      what_they_wrote: getWrittenTexts(engager.engagements),
      post: postDescription
    };
  }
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
    how_they_engaged: howTheyEngaged,
    what_they_wrote: getWrittenTexts(engager.engagements),
    post: postDescription
  };
}

/** A one-line description of the post, with the author's bio or headline for what they sell. */
export function describePost(post: SourcePost): string {
  const { author } = post;
  const oneLine = post.text.replace(/\s+/g, ' ').trim();
  const short = oneLine.length > 400 ? `${oneLine.slice(0, 397)}...` : oneLine;
  const bio = author.bio.trim() !== '' ? ` (${author.bio.replace(/\s+/g, ' ').trim()})` : '';
  const platform = getPostPlatform(post.postID);
  const who = platform === 'linkedin' ? author.name : `@${author.handle}`;
  return `A post on ${getPlatformName(platform)} by ${who}${bio}: ${short}`;
}

/** The yes probability of a yes/no answer, `{ noul: <probability> }`. */
export function parseYesProbability(answer: unknown): number {
  return zodNoul.parse(answer).noul;
}

/**
 * Jev's `{ answers: { role, potentialBuyer, genuineInterest } }`, read into a judgement. A
 * missing or unknown role counts as unrelated, never as a buyer role.
 */
export function parseJudgement(output: unknown): Judgement {
  const { answers } = zodJudgeOutput.parse(output);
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
  return zodAnyAnswers.safeParse(output).success;
}
