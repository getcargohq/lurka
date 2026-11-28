import { z } from 'zod';
import type { EngagementKind, JudgedPerson, Role } from '../types';
import { getRoleGroupLabel } from './roles';

/** The model paraphrases run on, through the `openAi.instruct` connector action. */
export const paraphraseModel = 'gpt-5-mini';

const systemPrompt = [
  'You summarise what people wrote under a post on X, for a public page that must not identify them.',
  'For each item, write one short third-person summary of what they said, under 12 words, starting with a verb.',
  'Examples: "Asked how to version plays without breaking them", "Says the team loses a day a week fixing outbound".',
  'Never quote their words, never name a person, company, product, handle or link, and use no quotation marks.',
  'Return JSON with an "items" array of { "index", "said" }.'
].join(' ');

const paraphraseSchema = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { index: { type: 'number' }, said: { type: 'string' } },
        required: ['index', 'said'],
        additionalProperties: false
      }
    }
  },
  required: ['items'],
  additionalProperties: false
};

/** One `openAi.instruct` call for every buyer who wrote something, by index. */
export function buildParaphraseRequest(texts: string[]) {
  const prompt = texts
    .map((text, index) => `${index}: ${text.replace(/\s+/g, ' ').slice(0, 400)}`)
    .join('\n');
  return {
    model: paraphraseModel,
    prompt,
    advancedSettings: { systemPrompt },
    output: { responseFormat: 'json_schema', jsonSchema: paraphraseSchema }
  };
}

const zodItems = z.object({
  items: z.array(z.object({ index: z.number(), said: z.string() })).catch([])
});

/** The paraphrases out of `runContext.action.answer`, the JSON object or its text, by index. */
export function parseParaphrases(action: unknown): string[] {
  const { answer } = z.object({ answer: z.unknown() }).catch({ answer: undefined }).parse(action);
  const value = z.string().safeParse(answer);
  const parsed = zodItems.safeParse(value.success === true ? parseJSON(value.data) : answer);
  if (parsed.success === false) return [];
  const byIndex: string[] = [];
  for (const item of parsed.data.items) byIndex[item.index] = item.said.trim();
  return byIndex;
}

/**
 * Whether a paraphrase may go on a public page: short, no handle, link or quotation mark, and
 * no run of four words lifted from what the person wrote.
 */
export function checkIsParaphraseSafe(original: string, paraphrase: string): boolean {
  if (paraphrase === '' || paraphrase.length > 90) return false;
  if (/@|https?:|www\.|["“”«»]/i.test(paraphrase) === true) return false;
  const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu);
  const originalWords = words(original);
  const paraphraseWords = words(paraphrase);
  if (originalWords === null || paraphraseWords === null) return true;
  const runs = (list: string[]) =>
    list
      .slice(0, Math.max(0, list.length - 3))
      .map((_, index) => list.slice(index, index + 4).join(' '));
  const originalRuns = runs(originalWords);
  return runs(paraphraseWords).some((run) => originalRuns.includes(run)) === false;
}

/** What a public page says when there is no safe paraphrase: how they engaged, no words. */
export function describeWithoutWords(kind: EngagementKind, text: string): string {
  if (kind === 'repost') return 'Reposted without a comment';
  if (text.includes('?') === true)
    return kind === 'quote' ? 'Quoted it with a question' : 'Asked a question';
  if (kind === 'quote') return text !== '' ? 'Quoted it with a comment' : 'Quoted the post';
  return text !== '' ? 'Replied with a comment' : 'Replied';
}

/** Words a public role may be made of: job words only, so a title never names a company. */
const roleWords = [
  'account',
  'advisor',
  'angel',
  'b2b',
  'bdr',
  'ceo',
  'cfo',
  'chief',
  'co',
  'coo',
  'cro',
  'cto',
  'demand',
  'designer',
  'developer',
  'director',
  'engineer',
  'engineering',
  'executive',
  'gen',
  'gtm',
  'growth',
  'head',
  'lead',
  'leader',
  'manager',
  'marketer',
  'marketing',
  'of',
  'ops',
  'operations',
  'owner',
  'partner',
  'partnerships',
  'president',
  'product',
  'revenue',
  'revops',
  'sales',
  'sdr',
  'senior',
  'svp',
  'vp',
  'yc',
  'and'
];

/**
 * The role a public page shows: the bio's title when every word of it is a job word, else the
 * group Jev put them in. A title like "CEO Acme" falls back, so a company is never named.
 */
export function getPublicRole(title: string, role: Role): string {
  const words = title.toLowerCase().match(/[a-z]+/g);
  const isPlain =
    words !== null &&
    title.length <= 28 &&
    /^[\p{L}\s,&/-]+$/u.test(title) === true &&
    words.every((word) => roleWords.includes(word));
  return isPlain === true ? title : getRoleGroupLabel(role);
}

/** The engagement a preview describes: the latest one with words, else the first. */
export function getPreviewEngagement(person: JudgedPerson) {
  const written = person.engagements.find((engagement) => engagement.text !== '');
  return written !== undefined ? written : person.engagements[0];
}

function parseJSON(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
