import { formatCount, pluralize } from '../../lib/format';
import { AUTOPOST_CONFIG } from '../../lib/lurkaConfig';
import type {
  AutopostDigest,
  AutopostDigestRead,
  AutopostPending,
  AutopostStep,
  PostSummary,
  PublicResult
} from '../../types';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
// X's own handle rule: anything else in a handle field is not a handle we will tag.
const HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/;

/**
 * Ways to say one read, written from its numbers only. They rotate, so two posts in a row never
 * read the same. None names or tags anyone: the quoted post shows whose launch it is.
 */
const QUOTE_TEMPLATES: ((engaged: number, couldBuy: number) => string)[] = [
  (engaged, couldBuy) =>
    `${pluralize(engaged, 'person', 'people')} engaged with this launch. ${formatCount(couldBuy)} could buy.`,
  (engaged, couldBuy) =>
    `${formatCount(couldBuy)} of the ${pluralize(engaged, 'person', 'people')} who engaged with this launch could buy.`,
  (engaged, couldBuy) =>
    `This launch drew ${pluralize(engaged, 'person', 'people')}. ${couldBuy === 1 ? '1 of them looks like a buyer' : `${formatCount(couldBuy)} of them look like buyers`}.`,
  (engaged, couldBuy) =>
    `Everyone who engaged with this launch, read: ${pluralize(engaged, 'person', 'people')}, ${formatCount(couldBuy)} who could buy.`
];

const DIGEST_HEADERS = [
  'Yesterday’s launches, read:',
  'Launches read yesterday, and who could buy:',
  'Who could buy among yesterday’s launches:'
];

/** A quote post only goes out when it fits and tags nobody. */
export function isPostable(text: string): boolean {
  return checkFitsPost(text) === true && text.includes('@') === false;
}

/** Whether a text fits in one post. */
export function checkFitsPost(text: string): boolean {
  return text.length <= AUTOPOST_CONFIG.postLimit;
}

/** The quote post for one finished read: its counts and the link to the answer. */
export function buildQuoteText(
  summary: PostSummary,
  answerURL: string,
  day: string,
  postIndex: number
): string {
  const template = QUOTE_TEMPLATES[getTemplateIndex(day, postIndex, QUOTE_TEMPLATES.length)];
  if (template === undefined) throw new RangeError('The template index wraps the template list.');
  return `${template(summary.counts.engaged, summary.breakdown.couldBuy)} ${answerURL}`;
}

/**
 * The digest on our own timeline: yesterday's biggest reads with buyers, most buyers first,
 * each tagging the author of the launch. Lines drop from the bottom until the post fits; with
 * fewer than two lines left there is no digest, since a list of one reads as a broken post.
 */
export function buildDigest(reads: AutopostDigestRead[], day: string): AutopostDigest | null {
  const listed = reads
    .filter((read) => checkIsWorthDigest(read.summary))
    .filter((read) => HANDLE_PATTERN.test(read.summary.post.authorHandle) === true)
    .sort((left, right) => right.summary.breakdown.couldBuy - left.summary.breakdown.couldBuy)
    .slice(0, AUTOPOST_CONFIG.digestSize);
  const header = DIGEST_HEADERS[getTemplateIndex(day, 0, DIGEST_HEADERS.length)];
  while (listed.length >= AUTOPOST_CONFIG.digestMinReads) {
    const lines = listed.map(
      (read) =>
        `@${read.summary.post.authorHandle}: ${formatCount(read.summary.breakdown.couldBuy)} of ${formatCount(read.summary.counts.engaged)} could buy: ${read.answerURL}`
    );
    const text = `${header}\n\n${lines.join('\n')}`;
    if (checkFitsPost(text) === true) {
      return { text, postIDs: listed.map((read) => read.postID) };
    }
    listed.pop();
  }
  return null;
}

/**
 * What a picked launch does now: post a finished read worth it, drop one that is not or that
 * failed, drop one that waited too long, or wait.
 */
export function getAutopostStep(
  pending: AutopostPending,
  result: PublicResult,
  text: (summary: PostSummary) => string,
  now: number
): AutopostStep {
  if (result.outcome === 'done') {
    if (checkIsWorthPosting(result.summary) === false) return { outcome: 'drop' };
    return { outcome: 'post', text: text(result.summary) };
  }
  if (result.outcome === 'failed') return { outcome: 'drop' };
  const waited = now - Date.parse(pending.pickedAt);
  if (Number.isFinite(waited) === false || waited > AUTOPOST_CONFIG.pendingLifetimeMilliseconds) {
    return { outcome: 'drop' };
  }
  return { outcome: 'wait' };
}

/** Days since 1970, so the rotation moves on each UTC day. */
function getDayNumber(day: string): number {
  const time = Date.parse(`${day}T00:00:00.000Z`);
  return Number.isFinite(time) === true ? Math.floor(time / DAY_MILLISECONDS) : 0;
}

/** Which template the nth post of a day uses: the next one along, starting somewhere new each day. */
function getTemplateIndex(day: string, postIndex: number, templateCount: number): number {
  return (getDayNumber(day) + postIndex) % templateCount;
}

/** Whether a read is big enough for the digest's scoreboard. */
function checkIsWorthDigest(summary: PostSummary): boolean {
  return (
    summary.breakdown.couldBuy > 0 && summary.counts.engaged >= AUTOPOST_CONFIG.digestMinEngaged
  );
}

/** Whether a read is worth a quote post on our own timeline: buyers, among enough people. */
function checkIsWorthPosting(summary: PostSummary): boolean {
  return summary.breakdown.couldBuy > 0 && summary.counts.engaged >= AUTOPOST_CONFIG.minPostEngaged;
}
