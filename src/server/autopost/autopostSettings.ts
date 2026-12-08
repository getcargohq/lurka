import { AUTOPOST_CONFIG } from '../../lib/lurkaConfig';
import type { AutopostSettings } from '../../types';
import { getCount, getSetting } from '../environment';
import { getXAccount } from '../x/xAccount';

/**
 * Autopost's settings: off unless LURKA_AUTOPOST_ENABLED is `true`, then the bot account's X
 * credentials are required. It runs dry, logging what it would read and post, unless
 * LURKA_AUTOPOST_DRY_RUN is `false`.
 */
export function getAutopostSettings(
  environment: Record<string, string | undefined> = process.env
): AutopostSettings {
  if (getSetting(environment, 'LURKA_AUTOPOST_ENABLED') !== 'true') return { outcome: 'off' };
  const xAccount = getXAccount(environment);
  if (xAccount.outcome === 'missing') return xAccount;
  return {
    outcome: 'on',
    isDryRun: getSetting(environment, 'LURKA_AUTOPOST_DRY_RUN') !== 'false',
    credentials: xAccount.credentials,
    account: xAccount.account,
    syncedAccountID: xAccount.syncedAccountID,
    limits: {
      dailyReads: getCount(environment, 'LURKA_AUTOPOST_DAILY_READS', AUTOPOST_CONFIG.dailyReads),
      dailyPosts: getCount(environment, 'LURKA_AUTOPOST_DAILY_POSTS', AUTOPOST_CONFIG.dailyPosts),
      discoverHourUTC: getHour(
        environment,
        'LURKA_AUTOPOST_DISCOVER_HOUR',
        AUTOPOST_CONFIG.discoverHourUTC
      ),
      postHourUTC: getHour(environment, 'LURKA_AUTOPOST_POST_HOUR', AUTOPOST_CONFIG.postHourUTC),
      digestHourUTC: getHour(
        environment,
        'LURKA_AUTOPOST_DIGEST_HOUR',
        AUTOPOST_CONFIG.digestHourUTC
      ),
      isDigestEnabled: getSetting(environment, 'LURKA_AUTOPOST_DIGEST') === 'true'
    }
  };
}

function getHour(
  environment: Record<string, string | undefined>,
  name: string,
  fallback: number
): number {
  const hour = getCount(environment, name, fallback);
  return hour <= 23 ? hour : fallback;
}
