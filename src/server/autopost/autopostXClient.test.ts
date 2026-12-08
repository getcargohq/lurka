import { describe, expect, it, vi } from 'vitest';
import type { XReplyRequest, XWriter } from '../../types';
import { createAutopostXClient } from './autopostXClient';

/** The writer replies and posts go through, recording each one. */
function createFakeWriter() {
  const posts: string[] = [];
  const replies: XReplyRequest[] = [];
  const writer: XWriter = {
    post: async (text) => {
      posts.push(text);
    },
    reply: async (request) => {
      replies.push(request);
    }
  };
  return { writer, posts, replies };
}

const CREDENTIALS = {
  consumerKey: 'consumer-key',
  consumerSecret: 'consumer-secret',
  accessToken: 'access-token',
  accessSecret: 'access-secret'
};

// Shaped after the recent search response in X's API v2 reference, with the expansions and
// fields autopost asks for. Not yet observed live: the bot's plan was not tried from here.
const SEARCH_BODY = {
  data: [
    {
      id: '2000',
      text: 'We just launched on Product Hunt https://t.co/abc',
      author_id: '70',
      created_at: '2026-11-27T10:00:00.000Z',
      public_metrics: {
        retweet_count: 30,
        reply_count: 40,
        like_count: 400,
        quote_count: 5,
        bookmark_count: 12,
        impression_count: 50000
      },
      entities: {
        hashtags: [{ start: 0, end: 5, tag: 'ship' }],
        mentions: [{ start: 20, end: 27, username: 'acmehq', id: '72' }],
        urls: [{ url: 'https://t.co/abc', expanded_url: 'https://acme.example' }]
      }
    },
    { id: '2001', text: 'Now live', author_id: '71' }
  ],
  includes: {
    users: [
      {
        id: '70',
        name: 'Acme',
        username: 'acme',
        description: 'Pricing tools.',
        created_at: '2022-01-01T00:00:00.000Z',
        public_metrics: { followers_count: 4000, following_count: 300, tweet_count: 900 }
      }
    ]
  },
  meta: { result_count: 2, newest_id: '2001', oldest_id: '2000', next_token: 'next-page' }
};

describe('autopost’s X client', () => {
  it('searches recent posts in the window, signed, into the fields the ranking needs', async () => {
    const send = vi.fn(async () => new Response(JSON.stringify(SEARCH_BODY), { status: 200 }));
    const client = createAutopostXClient(CREDENTIALS, createFakeWriter().writer, send);

    const page = await client.searchRecent({
      query: '("is live") lang:en -is:retweet -is:reply',
      startTime: '2026-11-26T16:00:00Z',
      endTime: '2026-11-27T16:00:00Z',
      nextToken: null
    });

    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    const requested = new URL(url);
    expect(requested.pathname).toBe('/2/tweets/search/recent');
    expect(requested.searchParams.get('query')).toBe('("is live") lang:en -is:retweet -is:reply');
    expect(requested.searchParams.get('start_time')).toBe('2026-11-26T16:00:00Z');
    expect(requested.searchParams.get('expansions')).toBe('author_id');
    expect(new Headers(init.headers).get('authorization')).toMatch(/^OAuth oauth_consumer_key=/);
    expect(page.nextToken).toBe('next-page');
    expect(page.candidates[0]).toMatchObject({
      postID: '2000',
      replyCount: 40,
      repostCount: 30,
      quoteCount: 5,
      hashtagCount: 1,
      cashtagCount: 0,
      mentionCount: 1,
      mentionedHandles: ['acmehq'],
      author: { userID: '70', handle: 'acme', followersCount: 4000 }
    });
    expect(page.candidates[1]).toMatchObject({
      postID: '2001',
      replyCount: 0,
      mentionedHandles: [],
      author: null
    });
  });

  it('replies under a launch and posts the digest through the writer, never X’s API', async () => {
    const send = vi.fn(async () => new Response('{}', { status: 500 }));
    const { writer, posts, replies } = createFakeWriter();
    const client = createAutopostXClient(CREDENTIALS, writer, send);

    await client.reply({ postID: '2000', text: '37 could buy.' });
    await client.post({ text: 'Digest' });

    expect(replies).toEqual([{ postID: '2000', text: '37 could buy.' }]);
    expect(posts).toEqual(['Digest']);
    expect(send).not.toHaveBeenCalled();
  });

  it('throws with X’s answer when search is refused', async () => {
    const send = vi.fn(async () => new Response('{"title":"Forbidden"}', { status: 403 }));
    const client = createAutopostXClient(CREDENTIALS, createFakeWriter().writer, send);

    await expect(
      client.searchRecent({ query: 'x', startTime: '', endTime: '', nextToken: null })
    ).rejects.toThrow('X answered HTTP 403');
  });
});
