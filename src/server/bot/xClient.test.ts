import { describe, expect, it, vi } from 'vitest';
import { createXBotClient } from './xClient';

vi.mock('server-only', () => ({}));

const credentials = {
  consumerKey: 'consumer-key',
  consumerSecret: 'consumer-secret',
  accessToken: 'access-token',
  accessSecret: 'access-secret'
};

// Shaped after the mentions timeline response in X's API v2 reference, with the expansions and
// fields the bot asks for.
const mentionsBody = {
  data: [
    {
      id: '5002',
      text: '@lurka who could buy? https://t.co/abc',
      author_id: '42',
      conversation_id: '5002',
      created_at: '2026-11-28T14:59:00.000Z',
      entities: {
        urls: [{ url: 'https://t.co/abc', expanded_url: 'https://x.com/acme/status/2000' }]
      }
    },
    {
      id: '5001',
      text: '@lurka who could buy?',
      author_id: '43',
      conversation_id: '1000',
      created_at: '2026-11-28T14:58:00.000Z',
      referenced_tweets: [{ type: 'replied_to', id: '1000' }]
    }
  ],
  includes: {
    users: [
      {
        id: '42',
        name: 'Ada',
        username: 'ada',
        created_at: '2020-01-01T00:00:00.000Z',
        public_metrics: { followers_count: 120, following_count: 10 }
      }
    ],
    tweets: [{ id: '1000', text: 'We shipped.', author_id: '7' }]
  },
  meta: { result_count: 2, newest_id: '5002', oldest_id: '5001', next_token: 'next-page' }
};

describe('the bot’s X client', () => {
  it('reads mentions since the last one, signed, into the fields the rules need', async () => {
    const send = vi.fn(async () => new Response(JSON.stringify(mentionsBody), { status: 200 }));
    const client = createXBotClient('900', credentials, send);

    const page = await client.getMentions({ sinceID: '4000', paginationToken: null });

    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    const requested = new URL(url);
    expect(requested.pathname).toBe('/2/users/900/mentions');
    expect(requested.searchParams.get('since_id')).toBe('4000');
    expect(requested.searchParams.get('expansions')).toBe('referenced_tweets.id,author_id');
    expect(new Headers(init.headers).get('authorization')).toMatch(/^OAuth oauth_consumer_key=/);
    expect(page.newestID).toBe('5002');
    expect(page.nextToken).toBe('next-page');
    expect(page.mentions[0]).toMatchObject({
      mentionID: '5002',
      repliedToID: null,
      linkURLs: ['https://x.com/acme/status/2000'],
      author: { userID: '42', followersCount: 120 }
    });
    expect(page.mentions[1]).toMatchObject({
      mentionID: '5001',
      repliedToID: '1000',
      repliedTo: { postID: '1000', authorID: '7', text: 'We shipped.' },
      author: null
    });
  });

  it('posts a reply in the mention’s thread', async () => {
    const send = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: { id: '7000', text: 'ok' } }), { status: 201 })
    );
    const client = createXBotClient('900', credentials, send);

    const posted = await client.postReply({ text: '41 of 2,300 could buy.', inReplyToID: '5001' });

    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.x.com/2/tweets');
    expect(JSON.parse(String(init.body))).toEqual({
      text: '41 of 2,300 could buy.',
      reply: { in_reply_to_tweet_id: '5001' }
    });
    expect(posted).toEqual({ postID: '7000' });
  });

  it('throws with X’s answer when a call fails', async () => {
    const send = vi.fn(async () => new Response('{"title":"Too Many Requests"}', { status: 429 }));
    const client = createXBotClient('900', credentials, send);

    await expect(client.getMentions({ sinceID: null, paginationToken: null })).rejects.toThrow(
      'X answered HTTP 429'
    );
  });
});
