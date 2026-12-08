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
 * Ways to say one read under the launch it read, written from its numbers only. They rotate, so
 * two replies in a row never read the same. None names or tags anyone: the reply already sits
 * under the launch.
 */
const LAUNCH_REPLY_TEMPLATES: ((engaged: number, couldBuy: number) => string)[] = [
  (engaged, couldBuy) =>
    `This launch drew ${pluralize(engaged, 'person', 'people')}. ${formatCount(couldBuy)} could buy.`,
  (engaged, couldBuy) =>
    `${formatCount(couldBuy)} of the ${pluralize(engaged, 'person', 'people')} who engaged with this launch could buy.`,
  (engaged, couldBuy) =>
    `${pluralize(engaged, 'person', 'people')} engaged with this launch. ${couldBuy === 1 ? '1 of them looks like a buyer' : `${formatCount(couldBuy)} of them look like buyers`}.`,
  (engaged, couldBuy) =>
    `Everyone who engaged with this launch, read: ${pluralize(engaged, 'person', 'people')}, ${formatCount(couldBuy)} who could buy.`
];

const DIGEST_HEADERS = [
  'Yesterday’s launches, read:',
  'Launches read yesterday, and who could buy:',
  'Who could buy among yesterday’s launches:'
];

/** Headers for a digest of one launch, so a single line never reads as a list cut short. */
const SINGLE_DIGEST_HEADERS = [
  'One launch from yesterday, read:',
  'A launch read yesterday, and who could buy:',
  'Who could buy in one of yesterday’s launches:'
];

/** A reply under a launch only goes out when it fits and tags nobody. */
export function isPostable(text: string): boolean {
  return checkFitsPost(text) === true && text.includes('@') === false;
}

/** Whether a text fits in one post. */
export function checkFitsPost(text: string): boolean {
  return text.length <= AUTOPOST_CONFIG.postLimit;
}

/** The reply under a launch for its finished read: its counts, and the link to its answer page. */
export function buildLaunchReplyText(
  summary: PostSummary,
  answerURL: string,
  day: string,
  replyIndex: number
): string {
  const template =
    LAUNCH_REPLY_TEMPLATES[getTemplateIndex(day, replyIndex, LAUNCH_REPLY_TEMPLATES.length)];
  if (template === undefined) throw new RangeError('The template index wraps the template list.');
  return `${template(summary.counts.engaged, summary.breakdown.couldBuy)} ${answerURL}`;
}

/**
 * The digest on our own timeline: yesterday's biggest reads with buyers, most buyers first,
 * each tagging the company that launched, or the launch's author when no company was found.
 * Lines drop from the bottom until the post fits. A digest of one launch takes a header that
 * speaks of one, so it never reads as a broken list.
 */
export function buildDigest(reads: AutopostDigestRead[], day: string): AutopostDigest | null {
  const listed = reads
    .filter((read) => checkIsWorthDigest(read.summary))
    .filter((read) => HANDLE_PATTERN.test(getDigestHandle(read)) === true)
    .sort((left, right) => right.summary.breakdown.couldBuy - left.summary.breakdown.couldBuy)
    .slice(0, AUTOPOST_CONFIG.digestSize);
  while (listed.length >= AUTOPOST_CONFIG.digestMinReads) {
    const headers = listed.length === 1 ? SINGLE_DIGEST_HEADERS : DIGEST_HEADERS;
    const header = headers[getTemplateIndex(day, 0, headers.length)];
    const lines = listed.map(
      (read) =>
        `@${getDigestHandle(read)}: ${formatCount(read.summary.breakdown.couldBuy)} of ${formatCount(read.summary.counts.engaged)} could buy: ${read.answerURL}`
    );
    const text = `${header}\n\n${lines.join('\n')}`;
    if (checkFitsPost(text) === true) {
      return { text, postIDs: listed.map((read) => read.postID) };
    }
    listed.pop();
  }
  return null;
}

/** Who a digest line tags: the launching company, else the launch's author. */
function getDigestHandle(read: AutopostDigestRead): string {
  return read.companyHandle !== null ? read.companyHandle : read.summary.post.authorHandle;
}

/**
 * What a picked launch does now: reply with a finished read worth it, drop one that is not or
 * that failed, drop one that waited too long, or wait.
 */
export function getAutopostStep(
  pending: AutopostPending,
  result: PublicResult,
  text: (summary: PostSummary) => string,
  now: number
): AutopostStep {
  if (result.outcome === 'done') {
    if (checkIsWorthPosting(result.summary) === false) return { outcome: 'drop' };
    return { outcome: 'reply', text: text(result.summary) };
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

/** Whether a read is worth a reply under its launch: buyers, among enough people. */
function checkIsWorthPosting(summary: PostSummary): boolean {
  return summary.breakdown.couldBuy > 0 && summary.counts.engaged >= AUTOPOST_CONFIG.minPostEngaged;
}
