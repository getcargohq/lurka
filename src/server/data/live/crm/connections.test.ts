import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { buildConnectURL, loadConnections, readConnections } from './connections';

function buildApi(list: () => Promise<unknown>, picks: unknown = null): Api {
  return {
    connection: { connector: { list } },
    oauth: { meta: { get: async () => picks } }
  } as unknown as Api;
}

const noChoice = { choices: [], inUse: null, isFollowingDefault: true };

describe('readConnections', () => {
  it('marks a tool connected only when Cargo has a connector for it', () => {
    expect(readConnections(['hubspot', 'openai'])).toEqual({
      hubspot: true,
      salesforce: false,
      slack: false
    });
  });
});

describe('loadConnections', () => {
  it('uses the default connector of each tool, unless one was picked', async () => {
    const connectors = [
      { uuid: 'sf', integrationSlug: 'salesforce', name: 'Sales org', isDefault: true },
      { uuid: 'old', integrationSlug: 'slack', name: 'Old Slack', isDefault: false },
      { uuid: 'team', integrationSlug: 'slack', name: 'Team Slack', isDefault: true }
    ];
    const api = buildApi(async () => ({ connectors }), { slack: 'old' });

    expect(await loadConnections(api)).toEqual({
      connections: { hubspot: false, salesforce: true, slack: true },
      connectorChoices: {
        hubspot: noChoice,
        salesforce: {
          choices: [{ uuid: 'sf', name: 'Sales org', isDefault: true }],
          inUse: { uuid: 'sf', name: 'Sales org' },
          isFollowingDefault: true
        },
        slack: {
          choices: [
            { uuid: 'old', name: 'Old Slack', isDefault: false },
            { uuid: 'team', name: 'Team Slack', isDefault: true }
          ],
          inUse: { uuid: 'old', name: 'Old Slack' },
          isFollowingDefault: false
        }
      }
    });
  });

  it('follows the default again when the picked connector is gone', async () => {
    const connectors = [
      { uuid: 'team', integrationSlug: 'slack', name: 'Team Slack', isDefault: true }
    ];
    const api = buildApi(async () => ({ connectors }), { slack: 'removed' });

    const { connectorChoices } = await loadConnections(api);

    expect(connectorChoices.slack.inUse).toEqual({ uuid: 'team', name: 'Team Slack' });
    expect(connectorChoices.slack.isFollowingDefault).toBe(true);
  });

  it('shows nothing connected when the list fails', async () => {
    const api = buildApi(async () => {
      throw new Error('offline');
    });

    expect(await loadConnections(api)).toEqual({
      connections: { hubspot: false, salesforce: false, slack: false },
      connectorChoices: { hubspot: noChoice, salesforce: noChoice, slack: noChoice }
    });
  });
});

it('buildConnectURL opens the workspace connectors page', () => {
  expect(buildConnectURL('abc')).toBe('https://app.getcargo.io/workspaces/abc/settings/connectors');
});
