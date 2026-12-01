import 'server-only';
import { AUTOPOST_CONFIG } from '../../lib/lurkaConfig';
import { zodXSearch } from '../../lib/validators';
import type {
  AutopostXClient,
  BotCredentials,
  LaunchCandidate,
  LaunchSearchPage
} from '../../types';
import { createXApi } from '../x/xApi';

/**
 * Autopost on X: recent search for launches, and posts on the bot account's own timeline that
 * may quote one.
 */
export function createAutopostXClient(
  credentials: BotCredentials,
  send: typeof fetch = fetch
): AutopostXClient {
  const api = createXApi(credentials, send);
  return {
    searchRecent: async (request) => {
      const parameters: Record<string, string> = {
        query: request.query,
        start_time: request.startTime,
        end_time: request.endTime,
        max_results: String(AUTOPOST_CONFIG.searchPageSize),
        sort_order: 'relevancy',
        expansions: 'author_id',
        'tweet.fields': 'public_metrics,created_at,author_id,entities',
        'user.fields': 'public_metrics,created_at,description,username'
      };
      if (request.nextToken !== null) parameters.next_token = request.nextToken;
      return parseLaunchSearchPage(await api.get('/tweets/search/recent', parameters));
    },
    post: (request) =>
      api.post(
        request.quotePostID !== null
          ? { text: request.text, quote_tweet_id: request.quotePostID }
          : { text: request.text }
      )
  };
}

/** A recent search page, read into the fields autopost ranks and filters on. */
function parseLaunchSearchPage(json: unknown): LaunchSearchPage {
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
