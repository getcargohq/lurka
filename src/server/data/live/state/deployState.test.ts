import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

function buildSession(stored: Record<string, unknown>, modelSlugs: string[] = []) {
  const api = {
    oauth: { meta: { get: async (key: string) => stored[key] } },
    storage: { model: { all: async () => ({ models: modelSlugs.map((slug) => ({ slug })) }) } }
  } as unknown as Api;
  return {
    api,
    apiURL: 'https://api.getcargo.io',
    accessToken: 'token',
    workspaceUuid: 'workspace-1',
    appURL: 'https://realreach.example.com'
  };
}

async function loadStateModule() {
  vi.resetModules();
  vi.stubEnv('REALREACH_STATE_VERSION', 'files-v1');
  return import('./deployState');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('whether the workspace needs a deploy', () => {
  it('needs one when nothing was ever deployed, and none after deploying this version', async () => {
    const { isStateCurrent } = await loadStateModule();

    expect(await isStateCurrent(buildSession({}))).toBe(false);
    expect(
      await isStateCurrent(buildSession({ project: { stateUuid: 'state-1', version: 'files-v1' } }))
    ).toBe(true);
    expect(
      await isStateCurrent(buildSession({ project: { stateUuid: 'state-1', version: 'old' } }))
    ).toBe(false);
  });

  it('waits only when an older version lacks the engagers model', async () => {
    const { isStateMissingModels } = await loadStateModule();
    const older = { project: { stateUuid: 'state-1', version: 'old' } };

    expect(await isStateMissingModels(buildSession(older))).toBe(true);
    expect(await isStateMissingModels(buildSession(older, ['realreach_engagers']))).toBe(false);
  });

  it('is not deployed before a first deploy finishes, and is at any version after', async () => {
    const { isStateDeployed } = await loadStateModule();

    expect(await isStateDeployed(buildSession({ project: { stateUuid: 's', version: '' } }).api)).toBe(
      false
    );
    expect(
      await isStateDeployed(buildSession({ project: { stateUuid: 's', version: 'old' } }).api)
    ).toBe(true);
  });
});
