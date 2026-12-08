import 'server-only';
import { BOT_CONFIG } from '../../lib/lurkaConfig';
import { zodXMentions } from '../../lib/validators';
import type { BotCredentials, BotMention, BotXClient, MentionsPage, XWriter } from '../../types';
import { createXApi } from '../x/xApi';

/**
 * The reply bot on X: the bot account's mentions timeline from X's API, and replies posted as
 * the account through `writer`.
 */
export function createXBotClient(
  userID: string,
  credentials: BotCredentials,
  writer: XWriter,
  send: typeof fetch = fetch
): BotXClient {
  const api = createXApi(credentials, send);
  return {
    getMentions: async (request) => {
      const parameters: Record<string, string> = {
        max_results: String(BOT_CONFIG.mentionsPerPage),
        expansions: 'referenced_tweets.id,author_id',
        'tweet.fields': 'referenced_tweets,conversation_id,author_id,created_at,entities',
        'user.fields': 'public_metrics,created_at'
      };
      if (request.sinceID !== null) parameters.since_id = request.sinceID;
      if (request.paginationToken !== null) parameters.pagination_token = request.paginationToken;
      const json = await api.get(`/users/${encodeURIComponent(userID)}/mentions`, parameters);
      return parseMentionsPage(json);
    },
    postReply: (request) => writer.reply({ postID: request.inReplyToID, text: request.text })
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
