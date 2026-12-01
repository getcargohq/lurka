import { afterEach, describe, expect, it, vi } from 'vitest';

const NAMES = ['LURKA_TEST_FIXTURES', 'CARGO_API_TOKEN', 'CARGO_API_URL', 'CARGO_WORKSPACE_UUID'];

function setEnvironment(nodeEnv: string, values: Record<string, string>) {
  vi.stubEnv('NODE_ENV', nodeEnv);
  for (const name of NAMES) vi.stubEnv(name, name in values ? values[name] : '');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('the result store', () => {
  it('refuses every call without the hosted token, with the reason', async () => {
    setEnvironment('production', {});
    vi.resetModules();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { getResultStore } = await import('./resultStore');

    const store = getResultStore();
    await expect(store.get('public:1')).rejects.toThrow('it needs CARGO_API_TOKEN');
    await expect(store.claim('public:2026-11-27', 5)).rejects.toThrow('CARGO_API_TOKEN');
  });
});
