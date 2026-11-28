import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { SlackDestination } from '../../../../types';
import { readConnectorInUse } from './connectorPicks';

export function createSlackDestinations(api: Api) {
  return {
    /** Slack's own list in Cargo: channels and people, through the connector Tiltly uses. */
    listSlackDestinations: async (): Promise<SlackDestination[]> => {
      const connector = await readConnectorInUse(api, 'slack');
      if (connector === null) return [];
      const { results } = await api.connection.connector.autocomplete({
        connectorUuid: connector.uuid,
        slug: 'listChannels',
        params: {}
      });
      return results.map((result) => ({
        id: result.value,
        label: result.label,
        group: result.parent !== undefined ? result.parent : 'Slack'
      }));
    }
  };
}
