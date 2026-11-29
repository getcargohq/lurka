import { NextResponse } from 'next/server';
import { normalizeError } from '@/lib/errors';
import { getBotSettings } from '@/server/bot/botSettings';
import { runBotTick } from '@/server/bot/tick';
import { createXBotClient } from '@/server/bot/xClient';
import { pollPublicResult, startPublicRead } from '@/server/data/publicResults';
import { getShareURL } from '@/server/publicLinks';
import { getResultStore } from '@/server/store/resultStore';

// The reads a tick starts run after its response, within this route's duration.
export const maxDuration = 800;

function isCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (secret === undefined || secret.trim() === '') return false;
  return request.headers.get('authorization') === `Bearer ${secret.trim()}`;
}

/**
 * The reply bot, called every minute by Vercel cron: answers "@lurka who could buy?" under a
 * post with its counts and the link. Does nothing unless LURKA_BOT_ENABLED is `true`.
 */
export async function GET(request: Request) {
  if (isCron(request) === false) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const settings = getBotSettings();
  if (settings.outcome === 'off') return NextResponse.json({ outcome: 'off' });
  if (settings.outcome === 'missing') {
    console.error(`The reply bot is on but missing ${settings.names.join(', ')}.`);
    return NextResponse.json({ outcome: 'missing', names: settings.names }, { status: 500 });
  }
  try {
    const report = await runBotTick({
      client: createXBotClient(settings.account.userID, settings.credentials),
      store: getResultStore(),
      account: settings.account,
      limits: settings.limits,
      startRead: (postID) => startPublicRead(postID, 'bot'),
      // Polling moves the line: a read the bot queued starts without anyone on its page.
      getResult: pollPublicResult,
      getAnswerURL: getShareURL,
      now: Date.now()
    });
    return NextResponse.json(report);
  } catch (error) {
    console.error(`The reply bot tick failed: ${normalizeError(error)}`);
    return NextResponse.json({ outcome: 'failed' }, { status: 500 });
  }
}
