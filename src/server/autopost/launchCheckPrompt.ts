import { z } from 'zod';
import { parseJSON } from '../../lib/json';
import { zodActionAnswer, zodLaunchVerdicts } from '../../lib/validators';
import type { LaunchCandidate } from '../../types';

/** The model the launch check runs on, through the `openAi.instruct` connector action. */
const LAUNCH_CHECK_MODEL = 'gpt-5-mini';

const SYSTEM_PROMPT = [
  'You check posts found on X by searching for launch phrases.',
  'For each post, answer isLaunch true only when the author, or the company they speak for, announces a software or B2B product they built that people can use or buy now.',
  'Answer false for news about someone else’s product; anything about crypto, tokens, stablecoins or trading; consumer hardware, cars, food, events, podcasts, videos or other media; posts asking others to share their launches; and giveaways.',
  'When unsure, answer false.',
  'Return JSON with an "items" array of { "id", "isLaunch" }, one per post.'
].join(' ');

const LAUNCH_CHECK_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, isLaunch: { type: 'boolean' } },
        required: ['id', 'isLaunch'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
};

/** One `openAi.instruct` call for every post to check, each with its id and its author's bio. */
export function buildLaunchCheckRequest(candidates: LaunchCandidate[]) {
  const prompt = candidates
    .map((candidate) => {
      const bio = candidate.author !== null ? candidate.author.description : '';
      return [
        `id: ${candidate.postID}`,
        `bio: ${bio !== '' ? bio.replace(/\s+/g, ' ').slice(0, 200) : 'none'}`,
        `post: ${candidate.text.replace(/\s+/g, ' ').slice(0, 600)}`
      ].join('\n');
    })
    .join('\n\n');
  return {
    model: LAUNCH_CHECK_MODEL,
    prompt,
    advancedSettings: { systemPrompt: SYSTEM_PROMPT },
    output: { responseFormat: 'json_schema', jsonSchema: LAUNCH_CHECK_SCHEMA }
  };
}

/**
 * The ids the model called launches, out of `runContext.action.answer`, the JSON object or its
 * text. An id it left out counts as no. An unusable answer throws, so the day is tried again.
 */
export function parseLaunchVerdicts(action: unknown): string[] {
  const { answer } = zodActionAnswer.parse(action);
  const text = z.string().safeParse(answer);
  const parsed = zodLaunchVerdicts.safeParse(text.success === true ? parseJSON(text.data) : answer);
  if (parsed.success === false) throw new Error('The launch check gave no usable answer.');
  return parsed.data.items.filter((item) => item.isLaunch === true).map((item) => item.id);
}
