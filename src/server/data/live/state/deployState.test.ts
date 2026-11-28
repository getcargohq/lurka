import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';

function buildSession(stored: Record<string, unknown>, modelSlugs: string[] = []) {
  const api = {
    oauth: { meta: { get: async (key: string) => stored[key] } },
    connection: {
      connector: {
        list: async () => ({
          connectors: [{ uuid: 'connector-2', integrationSlug: 'slack', name: 'Slack 2' }]
        })
      }
    },
    storage: { model: { all: async () => ({ models: modelSlugs.map((slug) => ({ slug })) }) } }
  } as unknown as Api;
  return {
    api,
    apiURL: 'https://api.getcargo.io',
    accessToken: 'token',
    workspaceUuid: 'workspace-1',
    appURL: 'https://signals.example.com'
  };
}

async function loadStateModule() {
  vi.resetModules();
  vi.stubEnv('TILTLY_STATE_VERSION', 'files-v1');
  return import('./deployState');
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('whether the workspace needs a deploy', () => {
  it('needs one when nothing was ever deployed', async () => {
    const { isStateCurrent } = await loadStateModule();

    expect(await isStateCurrent(buildSession({}))).toBe(false);
  });

  it('needs none after deploying this version, and one again when a setting or a pick changes', async () => {
    const { isStateCurrent } = await loadStateModule();
    const { createHash } = await import('node:crypto');
    const hash = createHash('sha256')
      .update(
        JSON.stringify({
          settings: { TILTLY_APP_URL: 'https://signals.example.com' },
          picks: {}
        })
      )
      .digest('hex');
    const deployed = { project: { stateUuid: 'state-1', version: `files-v1.${hash.slice(0, 8)}` } };

    expect(await isStateCurrent(buildSession(deployed))).toBe(true);
    expect(
      await isStateCurrent({ ...buildSession(deployed), appURL: 'https://other.example.com' })
    ).toBe(false);
    expect(
      await isStateCurrent(buildSession({ ...deployed, connectorPicks: { slack: 'connector-2' } }))
    ).toBe(false);
  });

  it('counts a pick whose connector was removed from Cargo as no pick', async () => {
    const { isStateCurrent } = await loadStateModule();
    const { createHash } = await import('node:crypto');
    const settings = { TILTLY_APP_URL: 'https://signals.example.com' };
    const version = (picks: Record<string, string>) =>
      `files-v1.${createHash('sha256').update(JSON.stringify({ settings, picks })).digest('hex').slice(0, 8)}`;
    const removedPick = { connectorPicks: { slack: 'connector-gone' } };

    expect(
      await isStateCurrent(
        buildSession({ ...removedPick, project: { stateUuid: 'state-1', version: version({}) } })
      )
    ).toBe(true);
    expect(
      await isStateCurrent(
        buildSession({
          ...removedPick,
          project: { stateUuid: 'state-1', version: version({ slack: 'connector-gone' }) }
        })
      )
    ).toBe(false);
  });
});

describe('whether pages must wait for an update', () => {
  const allModels = [
    'tiltly_organizations',
    'tiltly_contacts',
    'tiltly_company_state',
    'tiltly_feed_events',
    'tiltly_feed_companies',
    'tiltly_feed_people',
    'tiltly_feedback'
  ];
  const olderVersion = { project: { stateUuid: 'state-1', version: 'files-v0.abcdef12' } };

  it('waits only when an older version lacks a model this one reads', async () => {
    const { isStateMissingModels } = await loadStateModule();

    expect(await isStateMissingModels(buildSession(olderVersion, allModels))).toBe(false);
    expect(await isStateMissingModels(buildSession(olderVersion, allModels.slice(1)))).toBe(true);
  });
});

describe('whether Tiltly was ever deployed in the workspace', () => {
  it('is not before a first deploy finishes, and is at any version after', async () => {
    const { isStateDeployed } = await loadStateModule();
    const started = { project: { stateUuid: 'state-1', version: '' } };
    const deployed = { project: { stateUuid: 'state-1', version: 'files-v0.abcdef12' } };

    expect(await isStateDeployed(buildSession({}).api)).toBe(false);
    expect(await isStateDeployed(buildSession(started).api)).toBe(false);
    expect(await isStateDeployed(buildSession(deployed).api)).toBe(true);
  });
});
