import { zodXHandle } from '../../lib/validators';
import type { XAccountResult } from '../../types';
import { getSetting } from '../environment';

/** Every X credential the bot account reads with, reply bot and autopost alike. */
const CREDENTIAL_NAMES = [
  'X_BOT_CONSUMER_KEY',
  'X_BOT_CONSUMER_SECRET',
  'X_BOT_ACCESS_TOKEN',
  'X_BOT_ACCESS_SECRET',
  'X_BOT_USER_ID',
  'X_BOT_HANDLE'
];

/** The bot account and its X credentials from the environment, or the names still missing. */
export function getXAccount(environment: Record<string, string | undefined>): XAccountResult {
  const missing = CREDENTIAL_NAMES.filter((name) => getSetting(environment, name) === '');
  if (missing.length > 0) return { outcome: 'missing', names: missing };
  const handle = getSetting(environment, 'X_BOT_HANDLE').replace(/^@/, '');
  if (zodXHandle.safeParse(handle).success === false) {
    return { outcome: 'missing', names: ['X_BOT_HANDLE'] };
  }
  return {
    outcome: 'found',
    credentials: {
      consumerKey: getSetting(environment, 'X_BOT_CONSUMER_KEY'),
      consumerSecret: getSetting(environment, 'X_BOT_CONSUMER_SECRET'),
      accessToken: getSetting(environment, 'X_BOT_ACCESS_TOKEN'),
      accessSecret: getSetting(environment, 'X_BOT_ACCESS_SECRET')
    },
    account: { userID: getSetting(environment, 'X_BOT_USER_ID'), handle }
  };
}
