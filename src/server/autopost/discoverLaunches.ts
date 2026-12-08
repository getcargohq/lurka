import { normalizeError } from '../../lib/errors';
import { summarizePostText } from '../../lib/format';
import { AUTOPOST_CONFIG } from '../../lib/lurkaConfig';
import { zodAutopostPending } from '../../lib/validators';
import type {
  AutopostDiscovery,
  AutopostXClient,
  ConfirmedLaunch,
  LaunchCandidate,
  LaunchCheckResult,
  LaunchSearchRequest,
  LaunchSearchResult
} from '../../types';
import {
  AUTOPOST_PENDING_KEY,
  companyKey,
  dailyReadsBucket,
  dayReadsKey,
  discoverDayTriesBucket,
  discoveredBucket,
  discoverTryBucket,
  postReadBucket
} from './autopostKeys';
import type { AutopostTickDependencies } from './autopostTick.types';
import { buildLaunchQuery, getLaunchScore, getLaunchWindow, rankLaunches } from './launchDiscovery';

/**
 * The day's search, from the discover hour, until one starts a read. A search X refuses (a plan
 * without search, a rate limit), or that finds no launch worth reading, is tried again the next
 * hour, never every minute, and `discoverTriesPerDay` times a day at most.
 */
export async function discoverLaunches(
  dependencies: AutopostTickDependencies
): Promise<{ discovery: AutopostDiscovery | null; failure: string | null }> {
  const { client, store, account, isDryRun, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const mode = isDryRun === true ? 'dry' : 'live';
  const done = discoveredBucket(mode, day);
  if ((await store.count(done)) >= 1) return { discovery: null, failure: null };
  if ((await store.claim(discoverTryBucket(mode, isoNow.slice(0, 13)), 1)) === false) {
    return { discovery: null, failure: null };
  }
  const triesBucket = discoverDayTriesBucket(mode, day);
  if ((await store.claim(triesBucket, AUTOPOST_CONFIG.discoverTriesPerDay)) === false) {
    return { discovery: null, failure: null };
  }
  const search = await searchLaunches(client, now);
  if (search.outcome === 'failed') {
    console.error(`Autopost could not search X: ${search.failure}`);
    return { discovery: null, failure: search.failure };
  }
  const { candidates } = search;
  const { ranked, skipped } = rankLaunches(candidates, account.userID, now);
  // Launches read before are dropped before the check, so they never crowd out new ones.
  const unseen = await getUnseenLaunches(dependencies, ranked);
  const checked = unseen.slice(0, AUTOPOST_CONFIG.launchCheckSize);
  const check = await getConfirmedLaunches(dependencies, checked);
  if (check.outcome === 'failed') {
    console.error(`Autopost could not check the launches: ${check.failure}`);
    return { discovery: null, failure: check.failure };
  }
  const discovery: AutopostDiscovery = {
    searched: candidates.length,
    picked: [],
    skipped: {
      ...skipped,
      alreadySeen: ranked.length - unseen.length,
      notLaunch: checked.length - check.kept.length
    },
    readsStarted: 0
  };
  await startLaunchReads(dependencies, check.kept, discovery);
  if (discovery.picked.length > 0) {
    await store.claim(done, 1);
  } else {
    const tries = await store.count(triesBucket);
    console.info(
      `Autopost found no launch to read on try ${tries} of ${AUTOPOST_CONFIG.discoverTriesPerDay} today: ${JSON.stringify(discovery.skipped)}`
    );
  }
  return { discovery, failure: null };
}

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
async function searchLaunches(client: AutopostXClient, now: number): Promise<LaunchSearchResult> {
  const request = { query: buildLaunchQuery(), ...getLaunchWindow(now), nextToken: null };
  try {
    const candidates = await getLaunchPages(client, request, AUTOPOST_CONFIG.searchPages);
    return { outcome: 'found', candidates };
  } catch (error) {
    return { outcome: 'failed', failure: normalizeError(error) };
  }
}

/**
 * Starts the reads of the best launches, under the day's read cap, keeps them waiting for their
 * replies, and keeps each one's company for the digest. A dry run only logs which it would read.
 */
async function startLaunchReads(
  dependencies: AutopostTickDependencies,
  launches: ConfirmedLaunch[],
  discovery: AutopostDiscovery
): Promise<void> {
  const { store, limits, isDryRun, startRead, now } = dependencies;
  const isoNow = new Date(now).toISOString();
  const day = isoNow.slice(0, 10);
  const pending = [...zodAutopostPending.parse(await store.get<unknown>(AUTOPOST_PENDING_KEY))];
  for (const { candidate, companyHandle } of launches) {
    if (discovery.picked.length >= limits.dailyReads) break;
    const company = companyHandle !== null ? `@${companyHandle}` : 'no company';
    const line = `${candidate.postID} (score ${getLaunchScore(candidate)}, ${company}): ${summarizePostText(candidate.text, 80)}`;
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
    if (companyHandle !== null) await store.write(companyKey(candidate.postID), companyHandle);
    await store.prepend(dayReadsKey(day), candidate.postID, limits.dailyReads * 4);
    console.info(`Autopost started reading ${line}`);
  }
  if (isDryRun === false) await store.write(AUTOPOST_PENDING_KEY, pending);
}

/** The ranked launches neither waiting for their post nor read before, in ranked order. */
async function getUnseenLaunches(
  dependencies: AutopostTickDependencies,
  ranked: LaunchCandidate[]
): Promise<LaunchCandidate[]> {
  const { store } = dependencies;
  const pending = zodAutopostPending.parse(await store.get<unknown>(AUTOPOST_PENDING_KEY));
  const unseen: LaunchCandidate[] = [];
  for (const candidate of ranked) {
    const isPending = pending.some((entry) => entry.postID === candidate.postID);
    if (isPending === true) continue;
    if ((await store.count(postReadBucket(candidate.postID))) >= 1) continue;
    unseen.push(candidate);
  }
  return unseen;
}

/**
 * The launches a model calls a product launch by its maker, in ranked order, each verdict
 * logged. A check that fails is reported, so the day is tried again rather than read unchecked.
 */
async function getConfirmedLaunches(
  dependencies: AutopostTickDependencies,
  candidates: LaunchCandidate[]
): Promise<LaunchCheckResult> {
  const { checkLaunches } = dependencies;
  if (candidates.length === 0) return { outcome: 'checked', kept: [] };
  try {
    const confirmations = await checkLaunches(candidates);
    const kept: ConfirmedLaunch[] = [];
    for (const candidate of candidates) {
      const confirmation = confirmations.find((entry) => entry.postID === candidate.postID);
      if (confirmation !== undefined) {
        kept.push({ candidate, companyHandle: confirmation.companyHandle });
      }
      console.info(
        `Autopost launch check ${confirmation !== undefined ? 'kept' : 'dropped'} ${candidate.postID}: ${summarizePostText(candidate.text, 60)}`
      );
    }
    return { outcome: 'checked', kept };
  } catch (error) {
    return { outcome: 'failed', failure: normalizeError(error) };
  }
}
