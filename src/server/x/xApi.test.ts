import { describe, expect, it, vi } from 'vitest';
import { getAt } from '../../lib/testFixtures';
import { createXApi } from './xApi';

const CREDENTIALS = {
  consumerKey: 'consumer-key',
  consumerSecret: 'consumer-secret',
  accessToken: 'access-token',
  accessSecret: 'access-secret'
};

describe('the bot account on X', () => {
  it('signs each read with its query, and returns what X answered', async () => {
    const send = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      Response.json({ data: [] })
    );
    const api = createXApi(CREDENTIALS, send);

    expect(await api.get('/tweets/search/recent', { query: 'launched' })).toEqual({ data: [] });
    const [url, init] = getAt(send.mock.calls, 0);
    expect(String(url)).toBe('https://api.x.com/2/tweets/search/recent?query=launched');
    expect(new Headers(init !== undefined ? init.headers : {}).get('authorization')).toMatch(
      /^OAuth /
    );
  });

  it('posts on its timeline and returns the new post', async () => {
    const send = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      Response.json({ data: { id: '3000', text: 'Hello' } })
    );
    const api = createXApi(CREDENTIALS, send);

    expect(await api.post({ text: 'Hello' })).toEqual({ postID: '3000' });
    const [, init] = getAt(send.mock.calls, 0);
    expect(init !== undefined ? init.body : null).toBe('{"text":"Hello"}');
  });

  it('fails with X’s status and the start of its answer', async () => {
    const send = vi.fn(async () => new Response('x'.repeat(500), { status: 429 }));
    const api = createXApi(CREDENTIALS, send);

    await expect(api.get('/users/1/mentions', {})).rejects.toThrow(/^X answered HTTP 429: x{300}$/);
  });
});
