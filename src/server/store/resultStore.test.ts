import { afterEach, describe, expect, it, vi } from 'vitest';
import { createResultStore, getStoreChoice } from './resultStore';

const names = ['LURKA_TEST_FIXTURES', 'CARGO_API_TOKEN', 'CARGO_API_URL', 'CARGO_WORKSPACE_UUID'];

function setEnvironment(nodeEnv: string, values: Record<string, string>) {
  vi.stubEnv('NODE_ENV', nodeEnv);
  for (const name of names) vi.stubEnv(name, name in values ? values[name] : '');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('choosing the result store', () => {
  it('keeps results in the hosted workspace on its token', () => {
    setEnvironment('production', {
      CARGO_API_TOKEN: 'hosted-token',
      CARGO_WORKSPACE_UUID: 'workspace-uuid'
    });
    expect(getStoreChoice()).toEqual({
      kind: 'cargo',
      connection: {
        baseURL: 'https://api.getcargo.io',
        token: 'hosted-token',
        workspaceUuid: 'workspace-uuid'
      }
    });
  });

  it('uses the hosted workspace in development too', () => {
    setEnvironment('development', { CARGO_API_TOKEN: 'hosted-token' });
    expect(getStoreChoice().kind).toBe('cargo');
  });

  it('uses the cache folder for the end-to-end fixtures, which never call Cargo', () => {
    setEnvironment('production', { LURKA_TEST_FIXTURES: 'true', CARGO_API_TOKEN: 'hosted-token' });
    expect(getStoreChoice()).toEqual({ kind: 'file' });
  });

  it('uses the cache folder for the unit tests', () => {
    setEnvironment('test', { CARGO_API_TOKEN: 'hosted-token' });
    expect(getStoreChoice()).toEqual({ kind: 'file' });
  });

  it('refuses every call without the hosted token, with the reason', async () => {
    setEnvironment('production', {});
    const choice = getStoreChoice();
    expect(choice.kind).toBe('refused');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const store = createResultStore(choice);
    await expect(store.get('public:1')).rejects.toThrow('it needs CARGO_API_TOKEN');
    await expect(store.claim('public:2026-11-27', 5)).rejects.toThrow('CARGO_API_TOKEN');
  });
});
