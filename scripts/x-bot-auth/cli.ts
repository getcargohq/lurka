import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeOAuth, signOAuthRequest } from '../../src/server/x/oauth';

/**
 * Authorizes the bot account on an X app with OAuth 1.0a's PIN flow, then writes the bot's
 * credentials into the Vercel project's Production variables. No secret is ever printed.
 *
 *   1. Put the app's keys in `.env.bot.local` (git ignores it):
 *        X_BOT_CONSUMER_KEY=...
 *        X_BOT_CONSUMER_SECRET=...
 *   2. `npm run x-bot:auth` prints a link. Open it signed in to X as the bot account.
 *   3. `npm run x-bot:auth -- <PIN>` with the PIN X shows.
 */

const EXPECTED_HANDLE = 'lurka_ai';
const root = join(import.meta.dirname, '../..');
const keysFile = join(root, '.env.bot.local');
const pendingFile = join(root, '.cache', 'x-bot-auth.json');

function getKeys(): { consumerKey: string; consumerSecret: string } {
  if (existsSync(keysFile) === false) {
    throw new Error('Create .env.bot.local with X_BOT_CONSUMER_KEY and X_BOT_CONSUMER_SECRET.');
  }
  const values = Object.fromEntries(
    readFileSync(keysFile, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line.startsWith('#') === false && line.includes('='))
      .map((line) => [
        line.slice(0, line.indexOf('=')).trim(),
        line.slice(line.indexOf('=') + 1).trim()
      ])
  );
  const consumerKey = values.X_BOT_CONSUMER_KEY;
  const consumerSecret = values.X_BOT_CONSUMER_SECRET;
  if (
    consumerKey === undefined ||
    consumerSecret === undefined ||
    consumerKey === '' ||
    consumerSecret === ''
  ) {
    throw new Error('.env.bot.local needs both X_BOT_CONSUMER_KEY and X_BOT_CONSUMER_SECRET.');
  }
  return { consumerKey, consumerSecret };
}

/** A signed POST to one of X's OAuth endpoints, answered as form fields. */
async function postOAuth(
  url: string,
  keys: { consumerKey: string; consumerSecret: string },
  token: { value: string; secret: string },
  extra: Record<string, string>
): Promise<URLSearchParams> {
  const oauthParameters: Record<string, string> = {
    oauth_consumer_key: keys.consumerKey,
    oauth_nonce: randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_version: '1.0',
    ...extra
  };
  if (token.value !== '') oauthParameters.oauth_token = token.value;
  const signature = signOAuthRequest(
    { method: 'POST', url, formParameters: {} },
    { ...keys, accessToken: token.value, accessSecret: token.secret },
    oauthParameters
  );
  const header = Object.entries({ ...oauthParameters, oauth_signature: signature })
    .map(([key, value]) => `${encodeOAuth(key)}="${encodeOAuth(value)}"`)
    .join(', ');
  const response = await fetch(url, {
    method: 'POST',
    headers: { authorization: `OAuth ${header}` }
  });
  const body = await response.text();
  if (response.ok === false)
    throw new Error(`X answered ${response.status}: ${body.slice(0, 200)}`);
  return new URLSearchParams(body);
}

function setVercelVariable(name: string, value: string): void {
  const result = spawnSync(
    'npx',
    ['-y', 'vercel@latest', 'env', 'add', name, 'production', '--force'],
    {
      cwd: root,
      input: value,
      encoding: 'utf8'
    }
  );
  if (result.status !== 0) throw new Error(`Vercel refused ${name}: ${result.stderr.slice(-300)}`);
  console.log(`Set ${name} in Vercel (Production).`);
}

async function start(): Promise<void> {
  const keys = getKeys();
  const answer = await postOAuth(
    'https://api.x.com/oauth/request_token',
    keys,
    { value: '', secret: '' },
    { oauth_callback: 'oob' }
  );
  const token = answer.get('oauth_token');
  const secret = answer.get('oauth_token_secret');
  if (token === null || secret === null) throw new Error('X gave no request token.');
  writeFileSync(pendingFile, JSON.stringify({ token, secret }));
  chmodSync(pendingFile, 0o600);
  console.log(`Open this link signed in to X as @${EXPECTED_HANDLE}, authorize, and note the PIN:`);
  console.log(`https://api.x.com/oauth/authorize?oauth_token=${encodeURIComponent(token)}`);
  console.log('Then run: npm run x-bot:auth -- <PIN>');
}

async function finish(pin: string): Promise<void> {
  const keys = getKeys();
  if (existsSync(pendingFile) === false) throw new Error('Run npm run x-bot:auth first.');
  const pending = JSON.parse(readFileSync(pendingFile, 'utf8')) as {
    token: string;
    secret: string;
  };
  const answer = await postOAuth(
    'https://api.x.com/oauth/access_token',
    keys,
    { value: pending.token, secret: pending.secret },
    { oauth_verifier: pin }
  );
  rmSync(pendingFile, { force: true });
  const accessToken = answer.get('oauth_token');
  const accessSecret = answer.get('oauth_token_secret');
  const userID = answer.get('user_id');
  const handle = answer.get('screen_name');
  if (accessToken === null || accessSecret === null || userID === null || handle === null) {
    throw new Error('X gave no access token.');
  }
  if (handle.toLowerCase() !== EXPECTED_HANDLE) {
    throw new Error(
      `That PIN authorized @${handle}, not @${EXPECTED_HANDLE}. Sign in as @${EXPECTED_HANDLE} and start again.`
    );
  }
  setVercelVariable('X_BOT_CONSUMER_KEY', keys.consumerKey);
  setVercelVariable('X_BOT_CONSUMER_SECRET', keys.consumerSecret);
  setVercelVariable('X_BOT_ACCESS_TOKEN', accessToken);
  setVercelVariable('X_BOT_ACCESS_SECRET', accessSecret);
  setVercelVariable('X_BOT_USER_ID', userID);
  setVercelVariable('X_BOT_HANDLE', handle);
  console.log(
    `@${handle} is authorized. Delete .env.bot.local when you like; Vercel has the keys.`
  );
}

const pin = process.argv[2];
const run = pin !== undefined && pin !== '' ? finish(pin.trim()) : start();
run.catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
