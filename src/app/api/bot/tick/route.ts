import { NextResponse } from 'next/server';
import { normalizeError } from '@/lib/errors';
import { getAutopostSettings } from '@/server/autopost/autopostSettings';
import { runAutopostTick } from '@/server/autopost/autopostTick';
import { createAutopostXClient } from '@/server/autopost/autopostXClient';
import { checkLaunchesWithCargo } from '@/server/autopost/launchCheck';
import { getBotSettings } from '@/server/bot/botSettings';
import { runBotTick } from '@/server/bot/tick';
import { createXBotClient } from '@/server/bot/xClient';
import {
  getPublicReadsLeft,
  getPublicResult,
  pollPublicResult,
  startPublicRead
} from '@/server/data/publicResults';
import { getBotShareURL } from '@/server/publicLinks';
import { getSeedSettings } from '@/server/seed/seedSettings';
import { runSeedTick } from '@/server/seed/seedTick';
import { getUserPostsWithCargo } from '@/server/seed/seedTimeline';
import { getResultStore } from '@/server/store/resultStore';
import { buildHostedXWriter } from '@/server/x/cargoXWriter';

// The reads a tick starts run after its response, within this route's duration.
export const maxDuration = 800;

/**
 * The bot account's minute, called every minute by Vercel cron: the reply bot, autopost, then
 * seed reads. Each does nothing unless its flag (LURKA_BOT_ENABLED, LURKA_AUTOPOST_ENABLED,
 * LURKA_SEED_ENABLED) is `true`.
 */
export async function GET(request: Request) {
  if (isCron(request) === false) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const reply = await tickReplyBot();
  const autopost = await tickAutopost();
  const seed = await tickSeed();
  const isFailed = reply.isFailed === true || autopost.isFailed === true || seed.isFailed === true;
  return NextResponse.json(
    { reply: reply.body, autopost: autopost.body, seed: seed.body },
    { status: isFailed === true ? 500 : 200 }
  );
}

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (secret === undefined || secret.trim() === '') return false;
  return request.headers.get('authorization') === `Bearer ${secret.trim()}`;
}

/**
 * The reply bot: answers "@lurka who could buy?" under a post with its counts and the link,
 * reading mentions through X's API and replying as the synced account.
 */
async function tickReplyBot(): Promise<{ body: unknown; isFailed: boolean }> {
  const settings = getBotSettings();
  if (settings.outcome === 'off') return { body: { outcome: 'off' }, isFailed: false };
  if (settings.outcome === 'missing') {
    console.error(`Reply bot is on but missing ${settings.names.join(', ')}.`);
    return { body: { outcome: 'missing', names: settings.names }, isFailed: true };
  }
  try {
    const report = await runBotTick({
      client: createXBotClient(
        settings.account.userID,
        settings.credentials,
        buildHostedXWriter(settings.account.handle)
      ),
      store: getResultStore(),
      account: settings.account,
      limits: settings.limits,
      startRead: (postID) => startPublicRead(postID, 'bot'),
      // Polling moves the line: a read the bot queued starts without anyone on its page.
      getResult: pollPublicResult,
      getAnswerURL: getBotShareURL,
      now: Date.now()
    });
    return { body: report, isFailed: false };
  } catch (error) {
    console.error(`Reply bot tick failed: ${normalizeError(error)}`);
    return { body: { outcome: 'failed' }, isFailed: true };
  }
}

/**
 * Autopost: reads a few recent launches a day, replies under the ones with buyers, and posts the
 * optional digest, as the synced account.
 */
async function tickAutopost(): Promise<{ body: unknown; isFailed: boolean }> {
  const settings = getAutopostSettings();
  if (settings.outcome === 'off') return { body: { outcome: 'off' }, isFailed: false };
  if (settings.outcome === 'missing') {
    console.error(`Autopost is on but missing ${settings.names.join(', ')}.`);
    return { body: { outcome: 'missing', names: settings.names }, isFailed: true };
  }
  try {
    const report = await runAutopostTick({
      client: createAutopostXClient(
        settings.credentials,
        buildHostedXWriter(settings.account.handle)
      ),
      store: getResultStore(),
      account: settings.account,
      limits: settings.limits,
      isDryRun: settings.isDryRun,
      checkLaunches: checkLaunchesWithCargo,
      startRead: (postID) => startPublicRead(postID, 'bot'),
      getResult: pollPublicResult,
      getAnswerURL: getBotShareURL,
      now: Date.now()
    });
    return { body: report, isFailed: false };
  } catch (error) {
    console.error(`Autopost tick failed: ${normalizeError(error)}`);
    return { body: { outcome: 'failed' }, isFailed: true };
  }
}

/** Seed reads: starts public reads of known accounts' launches, and posts nothing on X. */
async function tickSeed(): Promise<{ body: unknown; isFailed: boolean }> {
  const settings = getSeedSettings();
  if (settings.outcome === 'off') return { body: { outcome: 'off' }, isFailed: false };
  if (settings.outcome === 'missing') {
    console.error(`Seed reads are on but missing ${settings.names.join(', ')}.`);
    return { body: { outcome: 'missing', names: settings.names }, isFailed: true };
  }
  try {
    const report = await runSeedTick({
      store: getResultStore(),
      handles: settings.handles,
      limits: settings.limits,
      getUserPosts: getUserPostsWithCargo,
      checkLaunches: checkLaunchesWithCargo,
      startRead: (postID) => startPublicRead(postID, 'bot'),
      getResult: getPublicResult,
      getPublicReadsLeft,
      now: Date.now()
    });
    return { body: report, isFailed: false };
  } catch (error) {
    console.error(`Seed tick failed: ${normalizeError(error)}`);
    return { body: { outcome: 'failed' }, isFailed: true };
  }
}
