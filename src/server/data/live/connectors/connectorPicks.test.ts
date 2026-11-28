import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { createConnectorPicks, keepPicksInWorkspace } from './connectorPicks';
import { createSlackDestinations } from './slackDestinations';

const connectors = [
  { uuid: 'team', name: 'Team Slack', integrationSlug: 'slack', isDefault: true },
  { uuid: 'eu', name: 'EU Slack', integrationSlug: 'slack', isDefault: false },
  { uuid: 'hs', name: 'HubSpot', integrationSlug: 'hubspot', isDefault: true }
];

function buildFakeApi() {
  const meta: Record<string, unknown> = {};
  const autocompletes: Record<string, unknown>[] = [];
  const api = {
    connection: {
      connector: {
        list: async () => ({ connectors }),
        autocomplete: async (payload: Record<string, unknown>) => {
          autocompletes.push(payload);
          return {
            results: [
              { value: 'C1', label: '#sales', parent: 'Public channels' },
              { value: 'U1', label: '@Ada Lovelace', parent: 'Users' }
            ]
          };
        }
      }
    },
    oauth: {
      meta: {
        get: async (key: string) => (key in meta ? meta[key] : null),
        set: async ({ key, value }: { key: string; value: unknown }) => {
          meta[key] = value;
        }
      }
    }
  } as unknown as Api;
  return { api, autocompletes };
}

describe('picking a connector', () => {
  it('uses the picked connector, then the default again once the pick is cleared', async () => {
    const { api } = buildFakeApi();
    const { pickConnector } = createConnectorPicks(api);

    const picked = await pickConnector('slack', 'eu');
    expect(picked.slack.inUse).toEqual({ uuid: 'eu', name: 'EU Slack' });
    expect(picked.slack.isFollowingDefault).toBe(false);

    const cleared = await pickConnector('slack', null);
    expect(cleared.slack.inUse).toEqual({ uuid: 'team', name: 'Team Slack' });
    expect(cleared.slack.isFollowingDefault).toBe(true);
  });

  it('refuses a connector of another tool or outside the workspace', async () => {
    const { pickConnector } = createConnectorPicks(buildFakeApi().api);

    await expect(pickConnector('slack', 'hs')).rejects.toThrow(
      'That connector is not in this workspace.'
    );
    await expect(pickConnector('slack', 'elsewhere')).rejects.toThrow(
      'That connector is not in this workspace.'
    );
  });
});

describe('the picks a deploy uses', () => {
  it('keeps only picks still in the workspace, under the tool they were picked for', () => {
    expect(
      keepPicksInWorkspace(connectors, { slack: 'eu', hubspot: 'gone', salesforce: 'hs' })
    ).toEqual({ slack: 'eu' });
  });
});

describe('listing Slack destinations', () => {
  it('reads Slack through the connector in use, grouped as Slack groups them', async () => {
    const { api, autocompletes } = buildFakeApi();
    await createConnectorPicks(api).pickConnector('slack', 'eu');

    const destinations = await createSlackDestinations(api).listSlackDestinations();

    expect(autocompletes).toEqual([{ connectorUuid: 'eu', slug: 'listChannels', params: {} }]);
    expect(destinations).toEqual([
      { id: 'C1', label: '#sales', group: 'Public channels' },
      { id: 'U1', label: '@Ada Lovelace', group: 'Users' }
    ]);
  });
});
