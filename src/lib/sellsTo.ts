import type { XPost } from '../types';
import { genericICP } from './jev';

/** The model the inference runs on, through the `openAi.instruct` connector action. */
export const sellsToModel = 'gpt-5-mini';

import { sellsToLimit } from './validators';

const systemPrompt = [
  'You read an X post and the profile of the account that posted it, and say in one short line who that company sells to.',
  'Write it as the object of "Could this person buy ...", for example: "a sales engagement tool for B2B outbound teams".',
  'Under 20 words, plain words, no marketing language.',
  'If the profile and post do not say what the company sells, answer exactly "a B2B software product".',
  'Return JSON with a single "sellsTo" field.'
].join(' ');

export const sellsToSchema = {
  type: 'object',
  properties: { sellsTo: { type: 'string' } },
  required: ['sellsTo'],
  additionalProperties: false
};

/** What `openAi.instruct` is asked: the author's profile, their website and the post. */
export function buildSellsToRequest(post: XPost): Record<string, unknown> {
  const { author } = post;
  const prompt = [
    `Account: ${author.name} (@${author.handle})`,
    author.bio !== '' ? `Bio: ${author.bio}` : 'Bio: none',
    author.website !== '' ? `Website: ${author.website}` : 'Website: none',
    `Post: ${post.text.slice(0, 1200)}`
  ].join('\n');
  return {
    model: sellsToModel,
    prompt,
    advancedSettings: { systemPrompt },
    output: { responseFormat: 'json_schema', jsonSchema: sellsToSchema }
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

/**
 * The line out of `runContext.action`, whose `answer` is the JSON object or its text.
 * Anything unusable falls back to the generic line, so judging never waits on it.
 */
export function readSellsTo(action: unknown): string {
  let answer: unknown = asRecord(action).answer;
  if (typeof answer === 'string') {
    try {
      answer = JSON.parse(answer) as unknown;
    } catch {
      return genericICP;
    }
  }
  const sellsTo = asRecord(answer).sellsTo;
  if (typeof sellsTo !== 'string') return genericICP;
  const cleaned = sellsTo.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  return cleaned !== '' ? cleaned.slice(0, sellsToLimit) : genericICP;
}
