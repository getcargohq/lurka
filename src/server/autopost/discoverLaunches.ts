import { normalizeError } from '../../lib/errors';
import { summarizePostText } from '../../lib/format';
import {
  buildLaunchQuery,
  getLaunchScore,
  getLaunchWindow,
  rankLaunches
} from '../../lib/launchDiscovery';
import { autopostConfig } from '../../lib/lurkaConfig';
import { zodAutopostPending } from '../../lib/validators';
import type {
  AutopostDiscovery,
  AutopostXClient,
  LaunchCandidate,
  LaunchSearchOutcome,
  LaunchSearchRequest
} from '../../types';
import {
  autopostPendingKey,
  dailyReadsBucket,
  dayReadsKey,
  discoveredBucket,
  discoverTryBucket,
  postReadBucket
} from './autopostKeys';
import type { AutopostTickDependencies } from './autopostTick.types';

/** Pages of recent search for launch posts, oldest call first, up to `pagesLeft` pages. */
async function getLaunchPages(
  client: AutopostXClient,
  request: LaunchSearchRequest,
  pagesLeft: number
): Promise<LaunchCandidate[]> {
  const page = await client.searchRecent(request);
  if (page.nextToken === null || pagesLeft <= 1) return page.candidates;
  const more = await getLaunchPages(
    client,
    { ...request, nextToken: page.nextToken },
    pagesLeft - 1
  );
  return [...page.candidates, ...more];
}

/** Launches posted 12 to 72 hours ago, or why X refused the search (no search on its plan, a rate limit). */
export async function searchLaunches(
  client: AutopostXClient,
  now: number
): Promise<LaunchSearchOutcome> {
  const request = { query: buildLaunchQuery(), ...getLaunchWindow(now), nextToken: null };
  try {
    const candidates = await getLaunchPages(client, request, autopostConfig.searchPages);
    return { outcome: 'found', candidates };
  } catch (error) {
    return { outcome: 'failed', failure: normalizeError(error) };
  }
}

/**
 * Starts the reads of the best launches not read yet, under the day's read cap, and keeps them
 * waiting for their quote posts. A dry run only logs which it would read.
 */
async function startLaunchReads(
  dependencies: AutopostTickDependencies,
  ranked: LaunchCandidate[],
  discovery: AutopostDiscovery
): Promise<void> {
  const { store, limits, isDryRun, startRead, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const pending = [...zodAutopostPending.parse(await store.get<unknown>(autopostPendingKey))];
  for (const candidate of ranked) {
    if (discovery.picked.length >= limits.dailyReads) break;
    const isPending = pending.some((entry) => entry.postID === candidate.postID);
    if (isPending === true || (await store.count(postReadBucket(candidate.postID))) >= 1) {
      const seen = discovery.skipped.alreadySeen;
      discovery.skipped.alreadySeen = (seen !== undefined ? seen : 0) + 1;
      continue;
    }
    const line = `${candidate.postID} (score ${getLaunchScore(candidate)}): ${summarizePostText(candidate.text, 80)}`;
    if (isDryRun === true) {
      discovery.picked.push(candidate.postID);
      console.info(`Autopost dry run would read ${line}`);
      continue;
    }
    if ((await store.claim(dailyReadsBucket(day), limits.dailyReads)) === false) break;
    if ((await store.claim(postReadBucket(candidate.postID), 1)) === false) continue;
    const start = await startRead(candidate.postID);
    if (start.outcome === 'refused') {
      console.error(`Autopost could not read ${candidate.postID}: ${start.message}`);
      continue;
    }
    discovery.picked.push(candidate.postID);
    discovery.readsStarted += 1;
    pending.push({ postID: candidate.postID, day, pickedAt: isoNow });
    await store.prepend(dayReadsKey(day), candidate.postID, limits.dailyReads * 4);
    console.info(`Autopost started reading ${line}`);
  }
  if (isDryRun === false) await store.write(autopostPendingKey, pending);
}

/**
 * The day's search, once per UTC day from the discover hour. A search X refuses (a plan without
 * search, a rate limit) is tried again the next hour, never every minute.
 */
export async function discoverLaunches(
  dependencies: AutopostTickDependencies
): Promise<{ discovery: AutopostDiscovery | null; failure: string | null }> {
  const { client, store, account, isDryRun, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const mode = isDryRun === true ? 'dry' : 'live';
  const done = discoveredBucket(mode, isoNow.slice(0, 10));
  if ((await store.count(done)) >= 1) return { discovery: null, failure: null };
  if ((await store.claim(discoverTryBucket(mode, isoNow.slice(0, 13)), 1)) === false) {
    return { discovery: null, failure: null };
  }
  const search = await searchLaunches(client, now);
  if (search.outcome === 'failed') {
    console.error(`Autopost could not search X: ${search.failure}`);
    return { discovery: null, failure: search.failure };
  }
  const { candidates } = search;
  const { ranked, skipped } = rankLaunches(candidates, account.userID, now);
  const checked = ranked.slice(0, autopostConfig.launchCheckSize);
  const check = await getConfirmedLaunches(dependencies, checked);
  if (check.outcome === 'failed') {
    console.error(`Autopost could not check the launches: ${check.failure}`);
    return { discovery: null, failure: check.failure };
  }
  if ((await store.claim(done, 1)) === false) return { discovery: null, failure: null };
  const discovery: AutopostDiscovery = {
    searched: candidates.length,
    picked: [],
    skipped: { ...skipped, notLaunch: checked.length - check.kept.length },
    readsStarted: 0
  };
  await startLaunchReads(dependencies, check.kept, discovery);
  return { discovery, failure: null };
}

/**
 * The launches a model calls a product launch by its maker, in ranked order, each verdict
 * logged. A check that fails is reported, so the day is tried again rather than read unchecked.
 */
async function getConfirmedLaunches(
  dependencies: AutopostTickDependencies,
  candidates: LaunchCandidate[]
): Promise<
  { outcome: 'checked'; kept: LaunchCandidate[] } | { outcome: 'failed'; failure: string }
> {
  const { checkLaunches } = dependencies;
  if (candidates.length === 0) return { outcome: 'checked', kept: [] };
  try {
    const launchIDs = await checkLaunches(candidates);
    const kept = candidates.filter((candidate) => launchIDs.includes(candidate.postID));
    for (const candidate of candidates) {
      const verdict = kept.includes(candidate) === true ? 'kept' : 'dropped';
      console.info(
        `Autopost launch check ${verdict} ${candidate.postID}: ${summarizePostText(candidate.text, 60)}`
      );
    }
    return { outcome: 'checked', kept };
  } catch (error) {
    return { outcome: 'failed', failure: normalizeError(error) };
  }
}
