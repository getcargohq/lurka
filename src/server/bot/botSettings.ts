import { BOT_CONFIG } from '../../lib/lurkaConfig';
import type { BotSettings } from '../../types';
import { getCount, getSetting } from '../environment';
import { getXAccount } from '../x/xAccount';

/**
 * The reply bot's settings: off unless LURKA_BOT_ENABLED is `true`, then every X credential
 * is required, and the limits take their env overrides over `botConfig`.
 */
export function getBotSettings(
  environment: Record<string, string | undefined> = process.env
): BotSettings {
  if (getSetting(environment, 'LURKA_BOT_ENABLED') !== 'true') return { outcome: 'off' };
  const xAccount = getXAccount(environment);
  if (xAccount.outcome === 'missing') return xAccount;
  return {
    outcome: 'on',
    credentials: xAccount.credentials,
    account: xAccount.account,
    syncedAccountID: xAccount.syncedAccountID,
    limits: {
      dailyReplies: getCount(environment, 'LURKA_BOT_DAILY_REPLIES', BOT_CONFIG.dailyReplies),
      authorDailyReplies: getCount(
        environment,
        'LURKA_BOT_AUTHOR_DAILY_REPLIES',
        BOT_CONFIG.authorDailyReplies
      ),
      minAccountAgeDays: getCount(
        environment,
        'LURKA_BOT_MIN_ACCOUNT_DAYS',
        BOT_CONFIG.minAccountAgeDays
      ),
      minFollowers: getCount(environment, 'LURKA_BOT_MIN_FOLLOWERS', BOT_CONFIG.minFollowers)
    }
  };
}
