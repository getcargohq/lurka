import 'server-only';
import { zodXPosted } from '../../lib/validators';
import type { BotCredentials, XApi } from '../../types';
import { buildOAuthHeader } from './oauth';

const API_URL = 'https://api.x.com/2';

/** X answers in a second or two; a call still waiting after this counts as failed. */
const TIMEOUT_MILLISECONDS = 15_000;

/**
 * The bot account on X API v2, signed with OAuth 1.0a user context: a read of any endpoint,
 * and a post on its own timeline. The reply bot and autopost both go through it.
 */
export function createXApi(credentials: BotCredentials, send: typeof fetch = fetch): XApi {
  return {
    get: async (path, parameters) => {
      const url = new URL(`${API_URL}${path}`);
      for (const [name, value] of Object.entries(parameters)) url.searchParams.set(name, value);
      const authorization = buildOAuthHeader(
        { method: 'GET', url: url.toString(), formParameters: {} },
        credentials
      );
      const response = await send(url.toString(), {
        headers: { authorization },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS)
      });
      if (response.ok === false) throw await getXFailure(response);
      return response.json();
    },
    post: async (body) => {
      const url = `${API_URL}/tweets`;
      const authorization = buildOAuthHeader(
        { method: 'POST', url, formParameters: {} },
        credentials
      );
      const response = await send(url, {
        method: 'POST',
        headers: { authorization, 'content-type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS)
      });
      if (response.ok === false) throw await getXFailure(response);
      return { postID: zodXPosted.parse(await response.json()).data.id };
    }
  };
}

/** X's error answer, short enough to log; it never holds a credential. */
async function getXFailure(response: Response): Promise<Error> {
  const text = await response.text();
  return new Error(`X answered HTTP ${response.status}: ${text.slice(0, 300)}`);
}
