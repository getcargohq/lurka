import {
  buildDigestText,
  buildQuoteText,
  getAutopostStep,
  isPostable
} from '../../lib/autopostText';
import { normalizeError } from '../../lib/errors';
import { zodAutopostPending, zodPostIDList } from '../../lib/validators';
import type {
  AutopostPending,
  AutopostPostOutcome,
  AutopostTickCounts,
  AutopostTickReport,
  PostSummary
} from '../../types';
import {
  autopostPendingKey,
  autopostTickBucket,
  dailyPostsBucket,
  dayReadsKey,
  digestBucket,
  hourSlotBucket,
  postedBucket
} from './autopostKeys';
import type { AutopostTickDependencies } from './autopostTick.types';
import { discoverLaunches } from './discoverLaunches';

const dayMilliseconds = 24 * 60 * 60 * 1000;

/**
 * Posts one finished read as a quote of its launch. The hour's slot and the day's cap are
 * claimed first, then the post's own marker, so a retry or an overlapping tick never posts a
 * launch twice and never posts twice in one hour.
 */
async function postLaunch(
  dependencies: AutopostTickDependencies,
  entry: AutopostPending,
  text: string,
  report: AutopostTickCounts
): Promise<AutopostPostOutcome> {
  const { store, limits, isDryRun, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  if (isDryRun === true) {
    if ((await store.claim(postedBucket('dry', entry.postID), 1)) === true) {
      report.wouldPost.push(text);
      dependencies.log(`Autopost dry run would quote ${entry.postID}: ${text}`);
    }
    return 'dropped';
  }
  if ((await store.count(hourSlotBucket(isoNow.slice(0, 13)))) >= 1) return 'kept';
  if ((await store.claim(hourSlotBucket(isoNow.slice(0, 13)), 1)) === false) return 'kept';
  if ((await store.claim(dailyPostsBucket(isoNow.slice(0, 10)), limits.dailyPosts)) === false) {
    return 'kept';
  }
  if ((await store.claim(postedBucket('live', entry.postID), 1)) === false) return 'dropped';
  try {
    await dependencies.client.post({ text, quotePostID: entry.postID });
    dependencies.log(`Autopost quoted ${entry.postID}: ${text}`);
    return 'posted';
  } catch (error) {
    dependencies.log(`Autopost could not quote ${entry.postID}: ${normalizeError(error)}`);
    return 'dropped';
  }
}

/**
 * Moves every picked launch along: polling its read (which also moves the public line), then,
 * from the post hour, quoting at most one finished read per tick under the day's cap.
 */
async function postReadyLaunches(
  dependencies: AutopostTickDependencies,
  report: AutopostTickCounts
): Promise<void> {
  const { store, limits, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const isPostTime = new Date(now).getUTCHours() >= limits.postHourUTC;
  const pending = zodAutopostPending.parse(await store.get<unknown>(autopostPendingKey));
  if (pending.length === 0) return;
  const postsBefore = await store.count(dailyPostsBucket(day));
  const kept: AutopostPending[] = [];
  for (const entry of pending) {
    const result = await dependencies.getResult(entry.postID);
    const postsToday = postsBefore + report.posted;
    const buildText = (summary: PostSummary) =>
      buildQuoteText(summary, dependencies.getAnswerURL(entry.postID), day, postsToday);
    const step = getAutopostStep(entry, result, buildText, now);
    const canPost = isPostTime === true && report.posted === 0 && postsToday < limits.dailyPosts;
    if (step.outcome === 'wait' || (step.outcome === 'post' && canPost === false)) {
      kept.push(entry);
      continue;
    }
    if (step.outcome === 'drop' || isPostable(step.text) === false) {
      report.dropped += 1;
      continue;
    }
    const outcome = await postLaunch(dependencies, entry, step.text, report);
    if (outcome === 'kept') kept.push(entry);
    if (outcome === 'dropped') report.dropped += 1;
    if (outcome === 'posted') report.posted += 1;
  }
  if (dependencies.isDryRun === false) await store.write(autopostPendingKey, kept);
}

/** The optional digest of yesterday's reads with buyers, once per UTC day from its hour. */
async function postDigest(
  dependencies: AutopostTickDependencies,
  report: AutopostTickCounts
): Promise<void> {
  const { store, limits, isDryRun, now } = dependencies;
  if (limits.isDigestEnabled === false) return;
  if (new Date(now).getUTCHours() < limits.digestHourUTC) return;
  const day = new Date(now).toISOString().slice(0, 10);
  const marker = digestBucket(isDryRun === true ? 'dry' : 'live', day);
  if ((await store.count(marker)) >= 1) return;
  if ((await store.claim(marker, 1)) === false) return;
  const yesterday = new Date(now - dayMilliseconds).toISOString().slice(0, 10);
  const postIDs = zodPostIDList.parse(await store.get<unknown>(dayReadsKey(yesterday)));
  const reads: { summary: PostSummary; answerURL: string }[] = [];
  for (const postID of postIDs) {
    const result = await dependencies.getResult(postID);
    if (result.outcome === 'done') {
      reads.push({ summary: result.summary, answerURL: dependencies.getAnswerURL(postID) });
    }
  }
  const text = buildDigestText(reads, day);
  if (text === null || isPostable(text) === false) return;
  if (isDryRun === true) {
    report.wouldPost.push(text);
    dependencies.log(`Autopost dry run would post the digest: ${text}`);
    return;
  }
  try {
    await dependencies.client.post({ text, quotePostID: null });
    report.isDigestPosted = true;
  } catch (error) {
    dependencies.log(`Autopost could not post the digest: ${normalizeError(error)}`);
  }
}

/**
 * One run of autopost, from the bot's minute cron: from the discover hour, the day's search
 * picks launches and starts their reads; from the post hour, finished reads with buyers are
 * quoted, one per hour at most; the digest goes out once a day when it is on. One tick per
 * minute at most, so two overlapping cron calls never post twice.
 */
export async function runAutopostTick(
  dependencies: AutopostTickDependencies
): Promise<AutopostTickReport> {
  const { store, limits, now } = dependencies;
  const minute = new Date(now).toISOString().slice(0, 16);
  if ((await store.claim(autopostTickBucket(minute), 1)) === false) return { outcome: 'busy' };
  const report: AutopostTickCounts = {
    isDryRun: dependencies.isDryRun,
    discovery: null,
    discoveryFailure: null,
    posted: 0,
    dropped: 0,
    isDigestPosted: false,
    wouldPost: []
  };
  if (new Date(now).getUTCHours() >= limits.discoverHourUTC) {
    const { discovery, failure } = await discoverLaunches(dependencies);
    report.discovery = discovery;
    report.discoveryFailure = failure;
  }
  await postReadyLaunches(dependencies, report);
  await postDigest(dependencies, report);
  return { outcome: 'ticked', ...report };
}
