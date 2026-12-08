import { zodXHandle } from '../../lib/validators';
import type { XAccountResult } from '../../types';
import { getSetting } from '../environment';

/**
 * Every setting the bot account needs, reply bot and autopost alike: the X API credentials it
 * reads with, and `X_BOT_SYNCED_ACCOUNT_ID`, the id `x.listAccounts` gives its session synced
 * with Cargo's Chrome extension, which it posts with.
 */
const CREDENTIAL_NAMES = [
  'X_BOT_CONSUMER_KEY',
  'X_BOT_CONSUMER_SECRET',
  'X_BOT_ACCESS_TOKEN',
  'X_BOT_ACCESS_SECRET',
  'X_BOT_USER_ID',
  'X_BOT_HANDLE',
  'X_BOT_SYNCED_ACCOUNT_ID'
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
    account: { userID: getSetting(environment, 'X_BOT_USER_ID'), handle },
    syncedAccountID: getSetting(environment, 'X_BOT_SYNCED_ACCOUNT_ID')
  };
}
