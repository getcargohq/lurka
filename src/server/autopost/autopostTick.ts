import { normalizeError } from '../../lib/errors';
import { zodAutopostPending, zodPostIDList } from '../../lib/validators';
import type {
  AutopostDigestRead,
  AutopostPending,
  AutopostPostResult,
  AutopostTickCounts,
  AutopostTickReport,
  PostSummary
} from '../../types';
import {
  AUTOPOST_PENDING_KEY,
  autopostTickBucket,
  dailyPostsBucket,
  dayReadsKey,
  digestBucket,
  hourSlotBucket,
  postedBucket
} from './autopostKeys';
import { buildDigest, buildLaunchPostText, getAutopostStep, isPostable } from './autopostText';
import type { AutopostTickDependencies } from './autopostTick.types';
import { discoverLaunches } from './discoverLaunches';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/**
 * One run of autopost, from the bot's minute cron: from the discover hour, the day's search
 * picks launches and starts their reads; from the post hour, finished reads with buyers get a
 * standalone post, one per hour at most; the digest goes out once a day when it is on. One tick per
 * minute at most, so two overlapping cron calls never post twice.
 */
export async function runAutopostTick(
  dependencies: AutopostTickDependencies
): Promise<AutopostTickReport> {
  const { store, limits, isDryRun, now } = dependencies;
  const minute = new Date(now).toISOString().slice(0, 16);
  if ((await store.claim(autopostTickBucket(minute), 1)) === false) return { outcome: 'busy' };
  const report: AutopostTickCounts = {
    isDryRun,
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

/**
 * Posts one finished read on our own timeline, as a standalone post linking its answer page. X
 * refuses a quote or a reply to a post that does not mention the bot, so it is neither. The
 * hour's slot and the day's cap are claimed first, then the post's own marker, so a retry or an overlapping tick never posts a
 * launch twice and never posts twice in one hour.
 */
async function postLaunch(
  dependencies: AutopostTickDependencies,
  entry: AutopostPending,
  text: string,
  report: AutopostTickCounts
): Promise<AutopostPostResult> {
  const { client, store, limits, isDryRun, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  if (isDryRun === true) {
    if ((await store.claim(postedBucket('dry', entry.postID), 1)) === true) {
      report.wouldPost.push(text);
      console.info(`Autopost dry run would post ${entry.postID}: ${text}`);
    }
    return 'dropped';
  }
  // The digest marks the launches it lists, so a launch is never both listed and posted alone.
  if ((await store.count(postedBucket('live', entry.postID))) >= 1) return 'dropped';
  if ((await store.count(hourSlotBucket(isoNow.slice(0, 13)))) >= 1) return 'kept';
  if ((await store.claim(hourSlotBucket(isoNow.slice(0, 13)), 1)) === false) return 'kept';
  if ((await store.claim(dailyPostsBucket(isoNow.slice(0, 10)), limits.dailyPosts)) === false) {
    return 'kept';
  }
  if ((await store.claim(postedBucket('live', entry.postID), 1)) === false) return 'dropped';
  try {
    await client.post({ text });
    console.info(`Autopost posted ${entry.postID}: ${text}`);
    return 'posted';
  } catch (error) {
    console.error(`Autopost could not post ${entry.postID}: ${normalizeError(error)}`);
    return 'dropped';
  }
}

/**
 * Moves every picked launch along: polling its read (which also moves the public line), then,
 * from the post hour, posting at most one finished read per tick under the day's cap.
 */
async function postReadyLaunches(
  dependencies: AutopostTickDependencies,
  report: AutopostTickCounts
): Promise<void> {
  const { store, limits, isDryRun, getResult, getAnswerURL, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const isPostTime = new Date(now).getUTCHours() >= limits.postHourUTC;
  const pending = zodAutopostPending.parse(await store.get<unknown>(AUTOPOST_PENDING_KEY));
  if (pending.length === 0) return;
  const postsBefore = await store.count(dailyPostsBucket(day));
  const kept: AutopostPending[] = [];
  for (const entry of pending) {
    const result = await getResult(entry.postID);
    const postsToday = postsBefore + report.posted;
    const buildText = (summary: PostSummary) =>
      buildLaunchPostText(summary, getAnswerURL(entry.postID), day, postsToday);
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
  if (isDryRun === false) await store.write(AUTOPOST_PENDING_KEY, kept);
}

/**
 * The optional digest of yesterday's biggest reads with buyers, once per UTC day from its hour.
 * Unlike the launch posts it tags the author of each launch it lists. It leaves out launches
 * already posted, and marks the ones it lists so they are never posted alone after.
 */
async function postDigest(
  dependencies: AutopostTickDependencies,
  report: AutopostTickCounts
): Promise<void> {
  const { client, store, limits, isDryRun, getResult, getAnswerURL, now } = dependencies;
  if (limits.isDigestEnabled === false) return;
  if (new Date(now).getUTCHours() < limits.digestHourUTC) return;
  const day = new Date(now).toISOString().slice(0, 10);
  const marker = digestBucket(isDryRun === true ? 'dry' : 'live', day);
  if ((await store.count(marker)) >= 1) return;
  if ((await store.claim(marker, 1)) === false) return;
  const yesterday = new Date(now - DAY_MILLISECONDS).toISOString().slice(0, 10);
  const postIDs = zodPostIDList.parse(await store.get<unknown>(dayReadsKey(yesterday)));
  // Each skip is logged once: the day's marker is already claimed, so no later tick says why.
  if (postIDs.length === 0) {
    console.info(`Autopost skipped the ${day} digest: no launches were read on ${yesterday}`);
    return;
  }
  const reads: AutopostDigestRead[] = [];
  for (const postID of postIDs) {
    if ((await store.count(postedBucket('live', postID))) >= 1) continue;
    const result = await getResult(postID);
    if (result.outcome === 'done') {
      reads.push({ postID, summary: result.summary, answerURL: getAnswerURL(postID) });
    }
  }
  const digest = buildDigest(reads, day);
  if (digest === null) {
    console.info(
      `Autopost skipped the ${day} digest: none of the ${postIDs.length} launches read on ${yesterday} was big enough, not posted yet, and fit in one post (${reads.length} finished and not posted)`
    );
    return;
  }
  const { text } = digest;
  if (isDryRun === true) {
    report.wouldPost.push(text);
    console.info(`Autopost dry run would post the digest: ${text}`);
    return;
  }
  for (const postID of digest.postIDs) await store.claim(postedBucket('live', postID), 1);
  try {
    await client.post({ text });
    report.isDigestPosted = true;
    console.info(`Autopost posted the ${day} digest: ${text}`);
  } catch (error) {
    console.error(`Autopost could not post the digest: ${normalizeError(error)}`);
  }
}
