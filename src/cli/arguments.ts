import { PEOPLE_CONFIG, SELLS_TO_CONFIG } from '../lib/lurkaConfig';
import { parsePostID } from '../lib/postURL';
import type { CheckRequest, ParsedCommand, ParsedCount } from '../types';

export const DEFAULT_TOP_COUNT = 20;
export const DEFAULT_EMAIL_COUNT = 5;

const NOT_A_POST_MESSAGE =
  'That is not a link to a post on X or LinkedIn. Pass one like https://x.com/name/status/123 or https://www.linkedin.com/feed/update/urn:li:activity:123, or the post id.';

const FLAGS_WITH_VALUE = ['--sells-to', '--top', '--max-people', '--time-limit'];

/** `lurka <command> [options]` into what to do, or the reason it cannot be done. */
export function parseCommand(argv: string[]): ParsedCommand {
  const tokens = splitTokens(argv);
  if (tokens.includes('--version') === true || tokens.includes('-v') === true) {
    return { outcome: 'version' };
  }
  const [command, ...rest] = tokens;
  const isHelp = tokens.includes('--help') === true || tokens.includes('-h') === true;
  if (command === undefined || command === 'help') return { outcome: 'help', topic: 'general' };
  if (command !== 'check') {
    return isHelp === true
      ? { outcome: 'help', topic: 'general' }
      : {
          outcome: 'notParsed',
          message: `Unknown command "${command}". Try: npx lurka-ai check <post>`
        };
  }
  if (isHelp === true) return { outcome: 'help', topic: 'check' };
  return parseCheck(rest);
}

/**
 * Splits `--flag=value` into the flag and its value, and keeps every other word as it is, so
 * the parser below sees one shape for both spellings.
 */
function splitTokens(argv: string[]): string[] {
  return argv.flatMap((token) => {
    const separator = token.indexOf('=');
    if (token.startsWith('--') === false || separator === -1) return [token];
    return [token.slice(0, separator), token.slice(separator + 1)];
  });
}

function parseCount(value: string | undefined, flag: string, maximum: number): ParsedCount {
  if (value === undefined || isWholeNumber(value) === false) {
    return { outcome: 'notParsed', message: `${flag} takes a whole number.` };
  }
  const count = Number(value);
  if (count < 1 || count > maximum) {
    return { outcome: 'notParsed', message: `${flag} takes a number from 1 to ${maximum}.` };
  }
  return { outcome: 'parsed', count };
}

function isEmailCount(value: string | undefined): boolean {
  return value !== undefined && /^\d{1,3}$/.test(value) === true;
}

function isWholeNumber(value: string | undefined): boolean {
  return value !== undefined && /^\d+$/.test(value) === true;
}

function buildDefaultRequest(postID: string): CheckRequest {
  return {
    postID,
    isConfirmed: false,
    sellsTo: null,
    shouldSave: true,
    emailCount: 0,
    shouldCheckPromoters: true,
    format: 'markdown',
    topCount: DEFAULT_TOP_COUNT,
    sortCap: PEOPLE_CONFIG.workspaceSortCap,
    timeLimitMinutes: null,
    isFresh: false
  };
}

/** The words after `check`: one post, then flags in any order. */
function parseCheck(tokens: string[]): ParsedCommand {
  const positional: string[] = [];
  const options: { request: Partial<CheckRequest>; failure: string | null } = {
    request: {},
    failure: null
  };
  const cursor = { index: 0 };
  while (cursor.index < tokens.length && options.failure === null) {
    const token = tokens[cursor.index];
    cursor.index += 1;
    if (token === undefined) break;
    if (token.startsWith('-') === false) {
      positional.push(token);
      continue;
    }
    const takesValue = FLAGS_WITH_VALUE.includes(token);
    const value = takesValue === true ? tokens[cursor.index] : undefined;
    if (takesValue === true) cursor.index += 1;
    // A count is short; a post id is five digits or more, so `--emails <post>` keeps the post.
    const hasEmailCount = token === '--emails' && isEmailCount(tokens[cursor.index]) === true;
    const emailValue = hasEmailCount === true ? tokens[cursor.index] : undefined;
    if (hasEmailCount === true) cursor.index += 1;
    options.failure = applyFlag(options.request, token, value !== undefined ? value : emailValue);
  }
  if (options.failure !== null) return { outcome: 'notParsed', message: options.failure };
  if (positional.length === 0) {
    return { outcome: 'notParsed', message: 'Pass the post: npx lurka-ai check <post link or id>' };
  }
  const [postText] = positional;
  if (positional.length > 1 || postText === undefined) {
    return { outcome: 'notParsed', message: 'Pass one post at a time.' };
  }
  const postID = parsePostID(postText);
  if (postID === null) return { outcome: 'notParsed', message: NOT_A_POST_MESSAGE };
  return { outcome: 'check', request: { ...buildDefaultRequest(postID), ...options.request } };
}

/** Sets one flag on the request, and answers why it cannot, or null. */
function applyFlag(
  request: Partial<CheckRequest>,
  flag: string,
  value: string | undefined
): string | null {
  if (flag === '--yes' || flag === '-y') request.isConfirmed = true;
  else if (flag === '--save') request.shouldSave = true;
  else if (flag === '--no-save') request.shouldSave = false;
  else if (flag === '--no-promoter-check') request.shouldCheckPromoters = false;
  else if (flag === '--fresh') request.isFresh = true;
  else if (flag === '--json') request.format = 'json';
  else if (flag === '--csv') request.format = 'csv';
  else if (flag === '--sells-to') return applySellsTo(request, value);
  else if (flag === '--emails') return applyCount(request, 'emailCount', flag, value, 100);
  else if (flag === '--top') return applyCount(request, 'topCount', flag, value, 500);
  else if (flag === '--max-people') {
    return applyCount(request, 'sortCap', flag, value, PEOPLE_CONFIG.workspaceSortCap);
  } else if (flag === '--time-limit') {
    return applyCount(request, 'timeLimitMinutes', flag, value, 120);
  } else return `Unknown option "${flag}". See: npx lurka-ai check --help`;
  return null;
}

function applySellsTo(request: Partial<CheckRequest>, value: string | undefined): string | null {
  const sellsTo = value !== undefined ? value.trim() : '';
  if (sellsTo === '') return '--sells-to takes who you sell to, in plain words.';
  if (sellsTo.length > SELLS_TO_CONFIG.maxLength) {
    return `Keep --sells-to under ${SELLS_TO_CONFIG.maxLength} characters.`;
  }
  request.sellsTo = sellsTo;
  return null;
}

function applyCount(
  request: Partial<CheckRequest>,
  field: 'emailCount' | 'topCount' | 'sortCap' | 'timeLimitMinutes',
  flag: string,
  value: string | undefined,
  maximum: number
): string | null {
  if (field === 'emailCount' && value === undefined) {
    request.emailCount = DEFAULT_EMAIL_COUNT;
    return null;
  }
  const parsed = parseCount(value, flag, maximum);
  if (parsed.outcome === 'notParsed') return parsed.message;
  request[field] = parsed.count;
  return null;
}
