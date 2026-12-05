import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiMetaAdapter, META_CALL_LIMIT_MILLISECONDS } from './cargoMetaAdapter';

function setUp(meta: Record<string, unknown>) {
  return createApiMetaAdapter({ workspaceManagement: { meta } } as unknown as Api);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Cargo meta through the API client', () => {
  it('reads a key with its version, and a missing one as null', async () => {
    const adapter = setUp({
      get: async (key: string) =>
        key === 'public-index' ? { value: ['a'], version: 4 } : undefined
    });

    expect(await adapter.get('public-index')).toEqual({ value: ['a'], version: 4 });
    expect(await adapter.get('public.1')).toBeNull();
  });

  it('writes over a version with an expiry, and reports a version that moved', async () => {
    const calls: unknown[] = [];
    const answers = [
      { outcome: 'set', version: 2 },
      { outcome: 'notSet', reason: 'versionMismatch' }
    ];
    const adapter = setUp({
      set: async (payload: unknown) => {
        calls.push(payload);
        return answers.shift();
      }
    });

    expect(
      await adapter.set('claims.x', { used: 1 }, { ifVersion: 1, expiresInSeconds: 60 })
    ).toEqual({ outcome: 'written', version: 2 });
    expect(await adapter.set('claims.x', { used: 2 }, { ifVersion: 1 })).toEqual({
      outcome: 'versionMismatch'
    });
    expect(calls).toEqual([
      { key: 'claims.x', value: { used: 1 }, ifVersion: 1, expiresInSeconds: 60 },
      { key: 'claims.x', value: { used: 2 }, ifVersion: 1, expiresInSeconds: undefined }
    ]);
  });

  it('reads many keys in one call, keyed by name, and refuses more than a hundred', async () => {
    const calls: unknown[] = [];
    const adapter = setUp({
      getBulk: async (payload: unknown) => {
        calls.push(payload);
        return { entries: [{ key: 'public.1', value: 1, version: 1 }] };
      }
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const found = await adapter.getBulk(['public.1', 'public.2']);

    expect([...found.entries()]).toEqual([['public.1', { value: 1, version: 1 }]]);
    expect(calls).toEqual([{ keys: ['public.1', 'public.2'] }]);
    await expect(
      adapter.getBulk(Array.from({ length: 101 }, (_, index) => `public.${index}`))
    ).rejects.toThrow('at most 100 keys');
  });

  it('throws and logs a failed call instead of answering as if empty', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const adapter = setUp({
      get: async () => {
        throw new Error('API request failure');
      }
    });

    await expect(adapter.get('public.1')).rejects.toThrow(
      'Cargo meta GET public.1 failed: API request failure'
    );
  });

  it('gives up on a call Cargo never answers instead of waiting with it', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const adapter = setUp({ getBulk: () => new Promise(() => undefined) });

    const read = adapter.getBulk(['public-index']);
    const failure = expect(read).rejects.toThrow('no answer after');
    await vi.advanceTimersByTimeAsync(META_CALL_LIMIT_MILLISECONDS);

    await failure;
  });
});
