import 'server-only';
import { autopostConfig } from '../../lib/lurkaConfig';
import { zodXPosted, zodXSearch } from '../../lib/validators';
import type {
  AutopostXClient,
  BotCredentials,
  LaunchCandidate,
  LaunchSearchPage
} from '../../types';
import { buildOAuthHeader } from '../bot/oauth';
import { getXFailure } from '../bot/xClient';

const apiURL = 'https://api.x.com/2';

const timeoutMilliseconds = 15_000;

/** A recent search page, read into the fields autopost ranks and filters on. */
export function parseLaunchSearchPage(json: unknown): LaunchSearchPage {
  const body = zodXSearch.parse(json);
  const users = new Map(body.includes.users.map((user) => [user.id, user]));
  const candidates = body.data.map((post): LaunchCandidate => {
    const author = users.get(post.author_id);
    return {
      postID: post.id,
      text: post.text,
      createdAt: post.created_at,
      replyCount: post.public_metrics.reply_count,
      repostCount: post.public_metrics.retweet_count,
      quoteCount: post.public_metrics.quote_count,
      likeCount: post.public_metrics.like_count,
      cashtagCount: post.entities.cashtags.length,
      hashtagCount: post.entities.hashtags.length,
      mentionCount: post.entities.mentions.length,
      author:
        author !== undefined
          ? {
              userID: author.id,
              handle: author.username,
              description: author.description,
              createdAt: author.created_at,
              followersCount: author.public_metrics.followers_count,
              followingCount: author.public_metrics.following_count
            }
          : null
    };
  });
  return {
    candidates,
    nextToken: body.meta.next_token !== undefined ? body.meta.next_token : null
  };
}

/**
 * The bot account on X API v2 for autopost, signed with OAuth 1.0a user context: recent search
 * for launches, and posts on its own timeline that may quote one.
 */
export function createAutopostXClient(
  credentials: BotCredentials,
  send: typeof fetch = fetch
): AutopostXClient {
  return {
    searchRecent: async (request) => {
      const url = new URL(`${apiURL}/tweets/search/recent`);
      url.searchParams.set('query', request.query);
      url.searchParams.set('start_time', request.startTime);
      url.searchParams.set('end_time', request.endTime);
      url.searchParams.set('max_results', String(autopostConfig.searchPageSize));
      url.searchParams.set('sort_order', 'relevancy');
      url.searchParams.set('expansions', 'author_id');
      url.searchParams.set('tweet.fields', 'public_metrics,created_at,author_id,entities');
      url.searchParams.set('user.fields', 'public_metrics,created_at,description,username');
      if (request.nextToken !== null) url.searchParams.set('next_token', request.nextToken);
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
      return parseLaunchSearchPage(await response.json());
    },
    post: async (request) => {
      const url = `${apiURL}/tweets`;
      const authorization = buildOAuthHeader(
        { method: 'POST', url, formParameters: {} },
        credentials
      );
      const body =
        request.quotePostID !== null
          ? { text: request.text, quote_tweet_id: request.quotePostID }
          : { text: request.text };
      const response = await send(url, {
        method: 'POST',
        headers: { authorization, 'content-type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMilliseconds)
      });
      if (response.ok === false) throw await getXFailure(response);
      return { postID: zodXPosted.parse(await response.json()).data.id };
    }
  };
}
