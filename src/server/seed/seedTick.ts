import { normalizeError } from '../../lib/errors';
import { AUTOPOST_CONFIG, SEED_CONFIG } from '../../lib/lurkaConfig';
import type {
  LaunchCandidate,
  SeedCheckResult,
  SeedHandleMarker,
  SeedHandleResult,
  SeedSkip,
  SeedTickReport,
  SeedTimelineResult
} from '../../types';
import { postReadBucket } from '../autopost/autopostKeys';
import {
  seedDailyReadsBucket,
  seedDayDoneBucket,
  seedHandleKey,
  seedTickBucket,
  seedTryBucket
} from './seedKeys';
import {
  getSeedAgeHours,
  getSeedCandidates,
  getSeedEngagement,
  getSeedTimelineFailure,
  parseSeedTimeline
} from './seedPosts';
import type { SeedTickDependencies } from './seedTick.types';

const SKIP_LABELS: Record<SeedSkip, string> = {
  noLaunch: 'no launch',
  notFound: 'account not found',
  alreadyRead: 'already read',
  xRefused: 'X refused',
  checkFailed: 'launch check failed',
  readRefused: 'read refused'
};

/** Skips that end a handle for good; the others are tried again the next UTC day. */
const FINAL_SKIPS: SeedSkip[] = ['noLaunch', 'notFound', 'alreadyRead'];

/**
 * One run of seeding, from the bot's minute cron: from the seed hour, it works through the
 * handles not seeded yet, a few per minute, and starts a public read of each account's most
 * engaged launch until the day's cap. It never posts anything on X. The day ends when every
 * handle was tried, the cap is reached, or nothing is left.
 */
export async function runSeedTick(dependencies: SeedTickDependencies): Promise<SeedTickReport> {
  const { store, limits, getPublicReadsLeft, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  if (new Date(now).getUTCHours() < limits.hourUTC) return { outcome: 'waiting' };
  if ((await store.count(seedDayDoneBucket(day))) >= 1) return { outcome: 'doneToday' };
  if ((await store.claim(seedTickBucket(isoNow.slice(0, 16)), 1)) === false) {
    return { outcome: 'busy' };
  }
  const handles: Record<string, SeedHandleResult> = {};
  const report = { readsStarted: 0, handles };
  for (const handle of await getUnseededHandles(dependencies)) {
    if (Object.keys(report.handles).length >= SEED_CONFIG.handlesPerTick) {
      return { outcome: 'ticked', ...report };
    }
    if ((await store.count(seedDailyReadsBucket(day))) >= limits.dailyReads) break;
    // Seed reads wait behind the public line's budget, never past it: tomorrow's visitors come first.
    if ((await getPublicReadsLeft()) <= 0) return { outcome: 'ticked', ...report };
    if ((await store.claim(seedTryBucket(handle, day), 1)) === false) continue;
    const result = await seedHandle(dependencies, handle);
    report.handles[handle] = result;
    if (result.outcome === 'picked') report.readsStarted += 1;
    if (result.outcome === 'picked' || FINAL_SKIPS.includes(result.reason) === true) {
      await store.write<SeedHandleMarker>(seedHandleKey(handle), { day, result });
    }
    console.info(describeSeedResult(handle, result));
  }
  await store.claim(seedDayDoneBucket(day), 1);
  return { outcome: 'ticked', ...report };
}

/**
 * One handle: its recent posts, its own originals of the right age, the launch check on the most
 * engaged of them, then a public read of the most engaged launch, unless it was read before.
 */
async function seedHandle(
  dependencies: SeedTickDependencies,
  handle: string
): Promise<SeedHandleResult> {
  const { store, limits, startRead, now } = dependencies;
  const timeline = await getTimeline(dependencies, handle);
  if (timeline.outcome === 'notFound') return skip('notFound', 'X has no posts for this handle');
  if (timeline.outcome === 'refused') return skip('xRefused', timeline.failure);
  const candidates = getSeedCandidates(timeline.records, handle, now).slice(
    0,
    AUTOPOST_CONFIG.launchCheckSize
  );
  if (candidates.length === 0) {
    return skip(
      'noLaunch',
      `none of ${timeline.records.length} posts is its own, 12 hours to 180 days old`
    );
  }
  const check = await checkCandidates(dependencies, candidates);
  if (check.outcome === 'failed') return skip('checkFailed', check.failure);
  const picked = check.launch;
  if (picked === null) {
    return skip('noLaunch', `the launch check kept none of ${candidates.length} posts`);
  }
  if ((await isAlreadyRead(dependencies, picked.postID)) === true) {
    return skip('alreadyRead', picked.postID);
  }
  const day = new Date(now).toISOString().slice(0, 10);
  if ((await store.claim(seedDailyReadsBucket(day), limits.dailyReads)) === false) {
    return skip('readRefused', 'the day’s seed reads are used up');
  }
  if ((await store.claim(postReadBucket(picked.postID), 1)) === false) {
    return skip('alreadyRead', picked.postID);
  }
  const start = await startRead(picked.postID);
  if (start.outcome === 'refused') return skip('readRefused', start.message);
  if (start.outcome === 'answered') return skip('alreadyRead', picked.postID);
  return {
    outcome: 'picked',
    postID: picked.postID,
    engagement: getSeedEngagement(picked),
    ageHours: getSeedAgeHours(picked, now)
  };
}

/** The handles with no marker yet, in the order given. */
async function getUnseededHandles(dependencies: SeedTickDependencies): Promise<string[]> {
  const { store, handles } = dependencies;
  const markers = await store.getMany<SeedHandleMarker>(handles.map(seedHandleKey));
  return handles.filter((_handle, index) => markers[index] === null);
}

async function getTimeline(
  dependencies: SeedTickDependencies,
  handle: string
): Promise<SeedTimelineResult> {
  const { getUserPosts } = dependencies;
  try {
    return parseSeedTimeline(await getUserPosts(handle));
  } catch (error) {
    return getSeedTimelineFailure(error);
  }
}

/** The most engaged post the launch check keeps, or null; a failed check is reported. */
async function checkCandidates(
  dependencies: SeedTickDependencies,
  candidates: LaunchCandidate[]
): Promise<SeedCheckResult> {
  const { checkLaunches } = dependencies;
  try {
    const confirmations = await checkLaunches(candidates);
    const launch = candidates.find((candidate) =>
      confirmations.some((confirmation) => confirmation.postID === candidate.postID)
    );
    return { outcome: 'checked', launch: launch !== undefined ? launch : null };
  } catch (error) {
    return { outcome: 'failed', failure: normalizeError(error) };
  }
}

/** Read before by seeding or autopost, or by anyone on its public page. */
async function isAlreadyRead(dependencies: SeedTickDependencies, postID: string): Promise<boolean> {
  const { store, getResult } = dependencies;
  if ((await store.count(postReadBucket(postID))) >= 1) return true;
  return (await getResult(postID)).outcome !== 'notRead';
}

function skip(reason: SeedSkip, detail: string): SeedHandleResult {
  return { outcome: 'skipped', reason, detail };
}

/** The one log line a handle gets. */
function describeSeedResult(handle: string, result: SeedHandleResult): string {
  if (result.outcome === 'skipped') {
    return `Seed reads skipped @${handle}: ${SKIP_LABELS[result.reason]} (${result.detail})`;
  }
  const age =
    result.ageHours < 48
      ? `${result.ageHours} hours old`
      : `${Math.floor(result.ageHours / 24)} days old`;
  return `Seed reads picked ${result.postID} for @${handle} (engagement ${result.engagement}, ${age})`;
}
