import { botConfig } from '../../lib/lurkaConfig';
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
    limits: {
      dailyReplies: getCount(environment, 'LURKA_BOT_DAILY_REPLIES', botConfig.dailyReplies),
      authorDailyReplies: getCount(
        environment,
        'LURKA_BOT_AUTHOR_DAILY_REPLIES',
        botConfig.authorDailyReplies
      ),
      minAccountAgeDays: getCount(
        environment,
        'LURKA_BOT_MIN_ACCOUNT_DAYS',
        botConfig.minAccountAgeDays
      ),
      minFollowers: getCount(environment, 'LURKA_BOT_MIN_FOLLOWERS', botConfig.minFollowers)
    }
  };
}
