import { z } from 'zod';
import { parseJSON } from '../../lib/json';
import { zodActionAnswer, zodLaunchVerdicts } from '../../lib/validators';
import type { LaunchCandidate, LaunchConfirmation } from '../../types';

/** The model the launch check runs on, through the `openAi.instruct` connector action. */
const LAUNCH_CHECK_MODEL = 'gpt-5-mini';

const SYSTEM_PROMPT = [
  'You check posts found on X by searching for launch phrases.',
  'For each post, answer isLaunch true only when the author, or the company they speak for, announces a software or B2B product they built that people can use or buy now.',
  'Answer false for news about someone else’s product; anything about crypto, tokens, stablecoins or trading; consumer hardware, cars, food, events, podcasts, videos or other media; posts asking others to share their launches; and giveaways.',
  'When unsure, answer false.',
  'For a launch, companyHandle is the X handle, without the @, of the company or product launched: the author’s own handle when the author is that company’s account, else one of the handles the post mentions. Answer null when neither is the company, as when the author is a founder who mentions no company account.',
  'Return JSON with an "items" array of { "id", "isLaunch", "companyHandle" }, one per post.'
].join(' ');

const LAUNCH_CHECK_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          isLaunch: { type: 'boolean' },
          companyHandle: { type: ['string', 'null'] }
        },
        required: ['id', 'isLaunch', 'companyHandle'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
};

/**
 * One `openAi.instruct` call for every post to check, each with its id, its author's handle and
 * bio, and the handles it mentions.
 */
export function buildLaunchCheckRequest(candidates: LaunchCandidate[]) {
  const prompt = candidates
    .map((candidate) => {
      const bio = candidate.author !== null ? candidate.author.description : '';
      const mentions = candidate.mentionedHandles.map((handle) => `@${handle}`).join(' ');
      return [
        `id: ${candidate.postID}`,
        `author: ${candidate.author !== null ? `@${candidate.author.handle}` : 'unknown'}`,
        `bio: ${bio !== '' ? bio.replace(/\s+/g, ' ').slice(0, 200) : 'none'}`,
        `mentions: ${mentions !== '' ? mentions : 'none'}`,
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
 * The posts the model called launches, out of `runContext.action.answer`, the JSON object or
 * its text, each with its company's handle. An id it left out counts as no. An unusable answer
 * throws, so the day is tried again.
 */
export function parseLaunchVerdicts(
  action: unknown,
  candidates: LaunchCandidate[]
): LaunchConfirmation[] {
  const { answer } = zodActionAnswer.parse(action);
  const text = z.string().safeParse(answer);
  const parsed = zodLaunchVerdicts.safeParse(text.success === true ? parseJSON(text.data) : answer);
  if (parsed.success === false) throw new Error('The launch check gave no usable answer.');
  return parsed.data.items
    .filter((item) => item.isLaunch === true)
    .map((item) => {
      const candidate = candidates.find((entry) => entry.postID === item.id);
      return {
        postID: item.id,
        companyHandle:
          candidate !== undefined ? pickCompanyHandle(candidate, item.companyHandle) : null
      };
    });
}

/**
 * The model's company handle, only when it is the author's or one the post mentions, spelled as
 * X spelled it. Anything else is dropped rather than tagged: a model may make a handle up.
 */
function pickCompanyHandle(candidate: LaunchCandidate, picked: string | null): string | null {
  if (picked === null) return null;
  const wanted = picked.replace(/^@/, '').toLowerCase();
  const known = [...candidate.mentionedHandles];
  if (candidate.author !== null) known.push(candidate.author.handle);
  const found = known.find((handle) => handle.toLowerCase() === wanted);
  return found !== undefined ? found : null;
}
