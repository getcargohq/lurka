import { afterEach, describe, expect, it, vi } from 'vitest';
import { createResultStore, getStoreChoice } from './resultStore';

const names = [
  'KV_REST_API_URL',
  'KV_REST_API_TOKEN',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'LURKA_TEST_FIXTURES',
  'LURKA_STORE',
  'CARGO_API_TOKEN',
  'CARGO_API_URL',
  'CARGO_WORKSPACE_UUID'
];

function setEnvironment(nodeEnv: string, values: Record<string, string>) {
  vi.stubEnv('NODE_ENV', nodeEnv);
  for (const name of names) vi.stubEnv(name, name in values ? values[name] : '');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('choosing the result store', () => {
  it('uses Redis with the names Vercel KV sets', () => {
    setEnvironment('production', {
      KV_REST_API_URL: 'https://kv.upstash.io',
      KV_REST_API_TOKEN: 'kv-token'
    });
    expect(getStoreChoice()).toEqual({
      kind: 'redis',
      connection: { url: 'https://kv.upstash.io', token: 'kv-token' }
    });
  });

  it('uses Redis with the names Upstash sets', () => {
    setEnvironment('development', {
      UPSTASH_REDIS_REST_URL: 'https://up.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'up-token'
    });
    expect(getStoreChoice()).toEqual({
      kind: 'redis',
      connection: { url: 'https://up.upstash.io', token: 'up-token' }
    });
  });

  it('uses Cargo meta in the hosted workspace when LURKA_STORE is cargo, over Redis', () => {
    setEnvironment('production', {
      LURKA_STORE: 'cargo',
      CARGO_API_TOKEN: 'hosted-token',
      KV_REST_API_URL: 'https://kv.upstash.io',
      KV_REST_API_TOKEN: 'kv-token'
    });
    expect(getStoreChoice()).toEqual({
      kind: 'cargo',
      connection: {
        baseURL: 'https://api.getcargo.io',
        token: 'hosted-token',
        workspaceUuid: undefined
      }
    });
  });

  it('refuses LURKA_STORE=cargo without the hosted token', () => {
    setEnvironment('production', { LURKA_STORE: 'cargo' });
    expect(getStoreChoice()).toEqual({
      kind: 'refused',
      message:
        'LURKA_STORE=cargo keeps results in the hosted workspace, so it needs CARGO_API_TOKEN.'
    });
  });

  it('uses the cache folder in development without Redis', () => {
    setEnvironment('development', {});
    expect(getStoreChoice()).toEqual({ kind: 'file' });
  });

  it('uses the cache folder for the end-to-end fixtures on a production build', () => {
    setEnvironment('production', { LURKA_TEST_FIXTURES: 'true' });
    expect(getStoreChoice()).toEqual({ kind: 'file' });
  });

  it('refuses production without Redis, failing on first use with the reason', async () => {
    setEnvironment('production', {});
    const choice = getStoreChoice();
    expect(choice.kind).toBe('refused');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const store = createResultStore(choice);
    await expect(store.get('public:1')).rejects.toThrow('Lurka needs Redis in production');
    await expect(store.claim('public:2026-11-27', 5)).rejects.toThrow('KV_REST_API_URL');
  });

  it('refuses a URL without its token, anywhere', () => {
    setEnvironment('development', { KV_REST_API_URL: 'https://kv.upstash.io' });
    expect(getStoreChoice()).toEqual({
      kind: 'refused',
      message: 'KV_REST_API_URL and KV_REST_API_TOKEN must be set together; only one of them is.'
    });
  });
});
