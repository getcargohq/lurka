import { autopostConfig } from '../../lib/lurkaConfig';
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

function getHour(
  environment: Record<string, string | undefined>,
  name: string,
  fallback: number
): number {
  const hour = getCount(environment, name, fallback);
  return hour <= 23 ? hour : fallback;
}
