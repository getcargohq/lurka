import { createHmac, randomBytes } from 'node:crypto';
import type { BotCredentials, OAuthRequest } from '../../types';

/** RFC 3986 encoding, which OAuth 1.0a requires: encodeURIComponent leaves !'()* alone. */
export function encodeOAuth(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/**
 * The HMAC-SHA1 signature of a request: its method, its URL without the query, and every
 * query, form and oauth parameter, encoded, sorted and joined. A JSON body is not signed.
 */
export function signOAuthRequest(
  request: OAuthRequest,
  credentials: BotCredentials,
  oauthParameters: Record<string, string>
): string {
  const url = new URL(request.url);
  const pairs = [
    ...[...url.searchParams.entries()],
    ...Object.entries(request.formParameters),
    ...Object.entries(oauthParameters)
  ]
    .map(([key, value]): [string, string] => [encodeOAuth(key), encodeOAuth(value)])
    .sort(([leftKey, leftValue], [rightKey, rightValue]) => {
      if (leftKey !== rightKey) return leftKey < rightKey ? -1 : 1;
      if (leftValue === rightValue) return 0;
      return leftValue < rightValue ? -1 : 1;
    })
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  const baseURL = `${url.protocol}//${url.host}${url.pathname}`;
  const base = [request.method.toUpperCase(), encodeOAuth(baseURL), encodeOAuth(pairs)].join('&');
  const key = `${encodeOAuth(credentials.consumerSecret)}&${encodeOAuth(credentials.accessSecret)}`;
  return createHmac('sha1', key).update(base).digest('base64');
}

/** The Authorization header for a request signed as the bot account. */
export function buildOAuthHeader(
  request: OAuthRequest,
  credentials: BotCredentials,
  nonce: string = randomBytes(16).toString('hex'),
  timestamp: string = String(Math.floor(Date.now() / 1000))
): string {
  const oauthParameters = {
    oauth_consumer_key: credentials.consumerKey,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: timestamp,
    oauth_token: credentials.accessToken,
    oauth_version: '1.0'
  };
  const signature = signOAuthRequest(request, credentials, oauthParameters);
  const fields = Object.entries({ ...oauthParameters, oauth_signature: signature })
    .map(([key, value]) => `${encodeOAuth(key)}="${encodeOAuth(value)}"`)
    .join(', ');
  return `OAuth ${fields}`;
}
