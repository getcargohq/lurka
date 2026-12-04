import { z } from 'zod';
import type { SourcePost } from '../types';
import { GENERIC_ICP } from './jev';
import { parseJSON } from './json';
import { SELLS_TO_CONFIG } from './lurkaConfig';
import { formatHandle } from './platform';
import { zodActionAnswer, zodSellsTo } from './validators';

/** The model the inference runs on, through the `openAi.instruct` connector action. */
const SELLS_TO_MODEL = 'gpt-5-mini';

const SYSTEM_PROMPT = [
  'You read a post on X or LinkedIn and the profile of the account that posted it, and say in one short line who that company sells to.',
  'Write it as the object of "Could this person buy ...", for example: "a sales engagement tool for B2B outbound teams".',
  'Under 20 words, plain words, no marketing language.',
  'If the profile and post do not say what the company sells, answer exactly "a B2B software product".',
  'Return JSON with a single "sellsTo" field.'
].join(' ');

const SELLS_TO_SCHEMA = {
  type: 'object',
  properties: { sellsTo: { type: 'string' } },
  required: ['sellsTo'],
  additionalProperties: false
};

/** What `openAi.instruct` is asked: the author's profile, their website and the post. */
export function buildSellsToRequest(post: SourcePost): Record<string, unknown> {
  const { author } = post;
  const shownHandle = formatHandle(author.handle);
  const prompt = [
    shownHandle !== '' ? `Account: ${author.name} (${shownHandle})` : `Account: ${author.name}`,
    author.bio !== '' ? `Bio: ${author.bio}` : 'Bio: none',
    author.website !== '' ? `Website: ${author.website}` : 'Website: none',
    `Post: ${post.text.slice(0, 1200)}`
  ].join('\n');
  return {
    model: SELLS_TO_MODEL,
    prompt,
    advancedSettings: { systemPrompt: SYSTEM_PROMPT },
    output: { responseFormat: 'json_schema', jsonSchema: SELLS_TO_SCHEMA }
  };
}

/**
 * The line out of `runContext.action`, whose `answer` is the JSON object or its text.
 * Anything unusable falls back to the generic line, so sorting never waits on it.
 */
export function parseSellsTo(action: unknown): string {
  const { answer } = zodActionAnswer.parse(action);
  const text = z.string().safeParse(answer);
  const parsed = zodSellsTo.safeParse(text.success === true ? parseJSON(text.data) : answer);
  if (parsed.success === false) return GENERIC_ICP;
  const cleaned = parsed.data.sellsTo.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  return cleaned !== '' ? cleaned.slice(0, SELLS_TO_CONFIG.maxLength) : GENERIC_ICP;
}
