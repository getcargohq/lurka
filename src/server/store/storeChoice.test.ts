import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStoreChoice } from './storeChoice';

const NAMES = ['LURKA_TEST_FIXTURES', 'CARGO_API_TOKEN', 'CARGO_API_URL', 'CARGO_WORKSPACE_UUID'];

function setEnvironment(nodeEnv: string, values: Record<string, string>) {
  vi.stubEnv('NODE_ENV', nodeEnv);
  for (const name of NAMES) vi.stubEnv(name, name in values ? values[name] : '');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('choosing the result store', () => {
  it('keeps results in the hosted workspace on its token', () => {
    setEnvironment('production', {
      CARGO_API_TOKEN: 'hosted-token',
      CARGO_WORKSPACE_UUID: 'workspace-uuid'
    });
    expect(getStoreChoice()).toEqual({ kind: 'cargo' });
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

  it('refuses without the hosted token, and says why', () => {
    setEnvironment('production', {});
    expect(getStoreChoice()).toEqual({
      kind: 'refused',
      message: 'Lurka keeps results in the hosted workspace, so it needs CARGO_API_TOKEN.'
    });
  });
});
