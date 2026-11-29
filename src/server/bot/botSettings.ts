import { botConfig } from '../../lib/lurkaConfig';
import { xHandleBody } from '../../lib/validators';
import type { BotSettings } from '../../types';

const requiredNames = [
  'X_BOT_CONSUMER_KEY',
  'X_BOT_CONSUMER_SECRET',
  'X_BOT_ACCESS_TOKEN',
  'X_BOT_ACCESS_SECRET',
  'X_BOT_USER_ID',
  'X_BOT_HANDLE'
];

function getSetting(environment: Record<string, string | undefined>, name: string): string {
  const value = environment[name];
  return value !== undefined ? value.trim() : '';
}

function getCount(
  environment: Record<string, string | undefined>,
  name: string,
  fallback: number
): number {
  const value = getSetting(environment, name);
  return /^\d+$/.test(value) === true ? Number(value) : fallback;
}

/**
 * The reply bot's settings: off unless LURKA_BOT_ENABLED is `true`, then every X credential
 * is required, and the limits take their env overrides over `botConfig`.
 */
export function getBotSettings(
  environment: Record<string, string | undefined> = process.env
): BotSettings {
  if (getSetting(environment, 'LURKA_BOT_ENABLED') !== 'true') return { outcome: 'off' };
  const missing = requiredNames.filter((name) => getSetting(environment, name) === '');
  if (missing.length > 0) return { outcome: 'missing', names: missing };
  const handle = getSetting(environment, 'X_BOT_HANDLE').replace(/^@/, '');
  if (xHandleBody.safeParse(handle).success === false) {
    return { outcome: 'missing', names: ['X_BOT_HANDLE'] };
  }
  return {
    outcome: 'on',
    credentials: {
      consumerKey: getSetting(environment, 'X_BOT_CONSUMER_KEY'),
      consumerSecret: getSetting(environment, 'X_BOT_CONSUMER_SECRET'),
      accessToken: getSetting(environment, 'X_BOT_ACCESS_TOKEN'),
      accessSecret: getSetting(environment, 'X_BOT_ACCESS_SECRET')
    },
    account: { userID: getSetting(environment, 'X_BOT_USER_ID'), handle },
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
