import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

function buildSession(stored: Record<string, unknown>) {
  const api = {
    workspaceManagement: {
      meta: {
        get: async (key: string) => (key in stored ? { value: stored[key], version: 1 } : undefined)
      }
    }
  } as unknown as Api;
  return {
    api,
    apiURL: 'https://api.getcargo.io',
    accessToken: 'token',
    workspaceUuid: 'workspace-1',
    appURL: 'https://lurka.example.com'
  };
}

async function loadStateModule() {
  vi.resetModules();
  vi.stubEnv('LURKA_STATE_VERSION', 'files-v1');
  return import('./deployState');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('whether the workspace needs a deploy', () => {
  it('needs one when nothing was ever deployed, and none after deploying this version', async () => {
    vi.doMock('./runDeploy', () => ({
      runDeploy: async () => {
        throw new Error('Not expected to deploy');
      }
    }));
    const { updateState } = await loadStateModule();
    // A deploy that is needed starts, and stops at once on this session's missing storage.
    const isDeployNeeded = async (stored: Record<string, unknown>) =>
      (await updateState(buildSession(stored))) !== null;

    expect(await isDeployNeeded({})).toBe(true);
    expect(await isDeployNeeded({ project: { stateUuid: 'state-1', version: 'files-v1' } })).toBe(
      false
    );
    expect(await isDeployNeeded({ project: { stateUuid: 'state-1', version: 'old' } })).toBe(true);
  });

  it('is not deployed before a first deploy finishes, and is at any version after', async () => {
    const { isStateDeployed } = await loadStateModule();

    expect(
      await isStateDeployed(buildSession({ project: { stateUuid: 's', version: '' } }).api)
    ).toBe(false);
    expect(
      await isStateDeployed(buildSession({ project: { stateUuid: 's', version: 'old' } }).api)
    ).toBe(true);
  });
});

describe('deploying into a new workspace', () => {
  it('waits for the system of record before creating anything', async () => {
    vi.doMock('./runDeploy', () => ({
      runDeploy: async () => {
        throw new Error('Not expected to deploy');
      }
    }));
    const { deployState } = await loadStateModule();
    const session = buildSession({});
    const refused = {
      type: 'AuthorizationError',
      status: 403,
      reason: 'forbidden',
      message: 'No access'
    };
    const api = session.api as unknown as Record<string, unknown>;
    api.storage = {
      query: {
        execute: async () => {
          throw Object.assign(new Error('No access'), refused);
        }
      }
    };

    expect(await deployState({ ...session, workspaceUuid: 'workspace-new' })).toEqual({
      isDeployed: false,
      error: 'No access'
    });
    vi.doUnmock('./runDeploy');
  });
});
