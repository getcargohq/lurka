import { autopostConfig } from '../../lib/lurkaConfig';
import { zodXHandle } from '../../lib/validators';
import type { AutopostSettings } from '../../types';
import { botCredentialNames, getCount, getSetting } from '../bot/botSettings';

function getHour(
  environment: Record<string, string | undefined>,
  name: string,
  fallback: number
): number {
  const hour = getCount(environment, name, fallback);
  return hour <= 23 ? hour : fallback;
}

/**
 * Autopost's settings: off unless LURKA_AUTOPOST_ENABLED is `true`, then the bot account's X
 * credentials are required. It runs dry, logging what it would read and post, unless
 * LURKA_AUTOPOST_DRY_RUN is `false`.
 */
export function getAutopostSettings(
  environment: Record<string, string | undefined> = process.env
): AutopostSettings {
  if (getSetting(environment, 'LURKA_AUTOPOST_ENABLED') !== 'true') return { outcome: 'off' };
  const missing = botCredentialNames.filter((name) => getSetting(environment, name) === '');
  if (missing.length > 0) return { outcome: 'missing', names: missing };
  const handle = getSetting(environment, 'X_BOT_HANDLE').replace(/^@/, '');
  if (zodXHandle.safeParse(handle).success === false) {
    return { outcome: 'missing', names: ['X_BOT_HANDLE'] };
  }
  return {
    outcome: 'on',
    isDryRun: getSetting(environment, 'LURKA_AUTOPOST_DRY_RUN') !== 'false',
    credentials: {
      consumerKey: getSetting(environment, 'X_BOT_CONSUMER_KEY'),
      consumerSecret: getSetting(environment, 'X_BOT_CONSUMER_SECRET'),
      accessToken: getSetting(environment, 'X_BOT_ACCESS_TOKEN'),
      accessSecret: getSetting(environment, 'X_BOT_ACCESS_SECRET')
    },
    account: { userID: getSetting(environment, 'X_BOT_USER_ID'), handle },
    limits: {
      dailyReads: getCount(environment, 'LURKA_AUTOPOST_DAILY_READS', autopostConfig.dailyReads),
      dailyPosts: getCount(environment, 'LURKA_AUTOPOST_DAILY_POSTS', autopostConfig.dailyPosts),
      discoverHourUTC: getHour(
        environment,
        'LURKA_AUTOPOST_DISCOVER_HOUR',
        autopostConfig.discoverHourUTC
      ),
      postHourUTC: getHour(environment, 'LURKA_AUTOPOST_POST_HOUR', autopostConfig.postHourUTC),
      digestHourUTC: getHour(
        environment,
        'LURKA_AUTOPOST_DIGEST_HOUR',
        autopostConfig.digestHourUTC
      ),
      isDigestEnabled: getSetting(environment, 'LURKA_AUTOPOST_DIGEST') === 'true'
    }
  };
}
