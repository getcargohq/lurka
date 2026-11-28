import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeUpstash } from './fakeUpstash';
import { claimLifetimeSeconds, createRedisResultStore, ResultStoreError } from './redisResultStore';

const token = 'test-token';

function setUp(getDelayMilliseconds?: () => number, timeoutMilliseconds?: number) {
  const upstash = createFakeUpstash({ token, getDelayMilliseconds });
  const store = createRedisResultStore({
    url: 'https://fake.upstash.io/',
    token,
    fetch: upstash.fetch,
    timeoutMilliseconds
  });
  return { upstash, store };
}

const getJitter = () => Math.random() * 10;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the Redis result store', () => {
  it('writes, reads back and removes JSON values', async () => {
    const { upstash, store } = setUp();
    const run = { status: 'done', result: { people: 3, names: ['Ada', 'Lin'], ratio: 0.5 } };
    await store.write('public:1', run);

    expect(await store.read('public:1')).toEqual(run);
    expect(upstash.values.get('public:1')).toBe(JSON.stringify(run));
    expect(await store.read('public:2')).toBeNull();

    await store.write('public:1', { status: 'failed' });
    expect(await store.read('public:1')).toEqual({ status: 'failed' });

    await store.remove('public:1');
    expect(await store.read('public:1')).toBeNull();
    await store.remove('public:1');
  });

  it('keeps strings, numbers, booleans and nested lists exactly', async () => {
    const { store } = setUp();
    const values = [
      'plain',
      'quote " and slash / and é',
      0,
      -1.25,
      true,
      false,
      [[1], { a: null }]
    ];
    await Promise.all(values.map((value, index) => store.write(`value:${index}`, value)));

    expect(await Promise.all(values.map((_, index) => store.read(`value:${index}`)))).toEqual(
      values
    );
  });

  it('lets a daily cap be claimed only that many times, even all at once', async () => {
    const { upstash, store } = setUp(getJitter);
    const claims = await Promise.all(
      Array.from({ length: 12 }, () => store.claim('public:2026-11-27', 5))
    );

    expect(claims.filter((claimed) => claimed === true)).toHaveLength(5);
    expect(await store.count('public:2026-11-27')).toBe(5);
    expect(upstash.values.get('claims:public:2026-11-27')).toBe('5');
    expect(await store.claim('public:2026-11-28', 5)).toBe(true);
    expect(await store.count('public:2026-11-28')).toBe(1);
  });

  it('gives a claim bucket a lifetime once, so it expires and is not renewed by later claims', async () => {
    const { upstash, store } = setUp();
    await store.claim('visitor:abc', 3);
    expect(upstash.lifetimes.get('claims:visitor:abc')).toBe(claimLifetimeSeconds);
    expect(claimLifetimeSeconds).toBeGreaterThanOrEqual(8 * 24 * 60 * 60);

    upstash.lifetimes.set('claims:visitor:abc', 10);
    await store.claim('visitor:abc', 3);
    expect(upstash.lifetimes.get('claims:visitor:abc')).toBe(10);
  });

  it('never gives results or lists a lifetime', async () => {
    const { upstash, store } = setUp();
    await store.write('public:1', { status: 'done' });
    await store.prepend('public-index', '1', 3);

    expect(upstash.lifetimes.size).toBe(0);
  });

  it('counts nothing for a bucket never claimed', async () => {
    const { store } = setUp();
    expect(await store.count('public:2020-01-01')).toBe(0);
  });

  it('keeps a list newest first, each id once, capped, even when updated all at once', async () => {
    const { store } = setUp(getJitter);
    await Promise.all(['1', '2', '3', '4'].map((id) => store.prepend('public-index', id, 3)));
    const afterBurst = await store.read<string[]>('public-index');

    expect(afterBurst).toHaveLength(3);
    expect(new Set(afterBurst).size).toBe(3);

    await store.prepend('public-index', '9', 3);
    await store.prepend('public-index', '8', 3);
    await store.prepend('public-index', '7', 3);
    await store.prepend('public-index', '8', 3);
    expect(await store.read('public-index')).toEqual(['8', '7', '9']);
  });

  it('loses no id when many are prepended at once below the cap', async () => {
    const { store } = setUp(getJitter);
    const ids = Array.from({ length: 30 }, (_, index) => String(index));
    await Promise.all(ids.map((id) => store.prepend('public-index', id, 400)));

    expect([...((await store.read<string[]>('public-index')) as string[])].sort()).toEqual(
      [...ids].sort()
    );
  });

  it('replaces a value that is not a list when prepending, as the file store does', async () => {
    const { store } = setUp();
    await store.write('public-index', { not: 'a list' });
    await store.prepend('public-index', '1', 3);

    expect(await store.read('public-index')).toEqual(['1']);
  });

  it('sends the bearer token and fails on a refused one', async () => {
    const upstash = createFakeUpstash({ token });
    const store = createRedisResultStore({
      url: 'https://fake.upstash.io',
      token: 'wrong',
      fetch: upstash.fetch
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(store.read('public:1')).rejects.toThrow('Redis GET public:1 failed: HTTP 401');
  });

  it('throws and logs a Redis error instead of answering as if empty', async () => {
    const { upstash, store } = setUp();
    await store.write('public:1', { status: 'done' });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    upstash.failNextCalls({ status: 500, body: { error: 'ERR max requests limit exceeded' } });

    await expect(store.read('public:1')).rejects.toBeInstanceOf(ResultStoreError);
    await expect(store.claim('public:2026-11-27', 5)).rejects.toThrow(
      'Redis EVAL claims:public:2026-11-27 failed: HTTP 500: ERR max requests limit exceeded'
    );
    await expect(store.prepend('public-index', '1', 3)).rejects.toThrow(ResultStoreError);
    await expect(store.write('public:1', {})).rejects.toThrow(ResultStoreError);
    expect(logged).toHaveBeenCalledTimes(4);
  });

  it('throws on an answer that is not Upstash JSON', async () => {
    const store = createRedisResultStore({
      url: 'https://fake.upstash.io',
      token,
      fetch: async () => new Response('<html>Bad gateway</html>', { status: 502 })
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(store.read('public:1')).rejects.toThrow(
      'Redis GET public:1 failed: HTTP 502: <html>Bad gateway</html>'
    );
  });

  it('throws on a stored value that is not JSON', async () => {
    const { upstash, store } = setUp();
    upstash.values.set('public:1', 'not json');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(store.read('public:1')).rejects.toThrow('held a value that is not JSON');
  });

  it('gives up on a slow Redis after the timeout', async () => {
    const { store } = setUp(() => 500, 50);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const startedAt = Date.now();

    await expect(store.read('public:1')).rejects.toThrow(
      'Redis GET public:1 failed: no answer within 50 ms'
    );
    expect(Date.now() - startedAt).toBeLessThan(400);
  });
});
