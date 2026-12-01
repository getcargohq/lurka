import 'server-only';
import { botConfig } from '../../lib/lurkaConfig';
import { zodXMentions, zodXPosted } from '../../lib/validators';
import type { BotCredentials, BotMention, BotXClient, MentionsPage } from '../../types';
import { buildOAuthHeader } from './oauth';

const apiURL = 'https://api.x.com/2';

const timeoutMilliseconds = 10_000;

/** X's error answer, short enough to log; it never holds a credential. */
export async function getXFailure(response: Response): Promise<Error> {
  const text = await response.text();
  return new Error(`X answered HTTP ${response.status}: ${text.slice(0, 300)}`);
}

/**
 * The bot account on X API v2, signed with OAuth 1.0a user context: its mentions timeline,
 * and replies posted as the account.
 */
export function createXBotClient(
  userID: string,
  credentials: BotCredentials,
  send: typeof fetch = fetch
): BotXClient {
  return {
    getMentions: async (request) => {
      const url = new URL(`${apiURL}/users/${encodeURIComponent(userID)}/mentions`);
      url.searchParams.set('max_results', String(botConfig.mentionsPerPage));
      url.searchParams.set('expansions', 'referenced_tweets.id,author_id');
      url.searchParams.set(
        'tweet.fields',
        'referenced_tweets,conversation_id,author_id,created_at,entities'
      );
      url.searchParams.set('user.fields', 'public_metrics,created_at');
      if (request.sinceID !== null) url.searchParams.set('since_id', request.sinceID);
      if (request.paginationToken !== null) {
        url.searchParams.set('pagination_token', request.paginationToken);
      }
      const authorization = buildOAuthHeader(
        { method: 'GET', url: url.toString(), formParameters: {} },
        credentials
      );
      const response = await send(url.toString(), {
        headers: { authorization },
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMilliseconds)
      });
      if (response.ok === false) throw await getXFailure(response);
      return parseMentionsPage(await response.json());
    },
    postReply: async (request) => {
      const url = `${apiURL}/tweets`;
      const authorization = buildOAuthHeader(
        { method: 'POST', url, formParameters: {} },
        credentials
      );
      const response = await send(url, {
        method: 'POST',
        headers: { authorization, 'content-type': 'application/json' },
        body: JSON.stringify({
          text: request.text,
          reply: { in_reply_to_tweet_id: request.inReplyToID }
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMilliseconds)
      });
      if (response.ok === false) throw await getXFailure(response);
      return { postID: zodXPosted.parse(await response.json()).data.id };
    }
  };
}

/** X's mentions page, read into the fields the bot's rules need. */
function parseMentionsPage(json: unknown): MentionsPage {
  const body = zodXMentions.parse(json);
  const users = new Map(body.includes.users.map((user) => [user.id, user]));
  const tweets = new Map(body.includes.tweets.map((tweet) => [tweet.id, tweet]));
  const mentions = body.data.map((tweet): BotMention => {
    const reference = tweet.referenced_tweets.find((entry) => entry.type === 'replied_to');
    const repliedToID = reference !== undefined ? reference.id : null;
    const repliedTo = repliedToID !== null ? tweets.get(repliedToID) : undefined;
    const author = users.get(tweet.author_id);
    return {
      mentionID: tweet.id,
      text: tweet.text,
      authorID: tweet.author_id,
      createdAt: tweet.created_at,
      repliedToID,
      conversationID: tweet.conversation_id,
      repliedTo:
        repliedTo !== undefined
          ? { postID: repliedTo.id, authorID: repliedTo.author_id, text: repliedTo.text }
          : null,
      linkURLs: tweet.entities.urls.map((url) => url.expanded_url).filter((url) => url.length > 0),
      author:
        author !== undefined
          ? {
              userID: author.id,
              createdAt: author.created_at,
              followersCount: author.public_metrics.followers_count
            }
          : null
    };
  });
  return {
    mentions,
    newestID: body.meta.newest_id !== undefined ? body.meta.newest_id : null,
    nextToken: body.meta.next_token !== undefined ? body.meta.next_token : null
  };
}
