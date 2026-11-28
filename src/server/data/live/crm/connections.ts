import 'server-only';
import type { Api } from '@cargo-ai/api';
import { connections } from '../../../../lib/connections';
import type { ConnectionSlug, ConnectorChoice } from '../../../../types';
import { buildConnectorChoices, readConnectorPicks } from '../connectors/connectorPicks';

const cargoAppURL = 'https://app.getcargo.io';

export function readConnections(integrationSlugs: string[]): Record<ConnectionSlug, boolean> {
  return Object.fromEntries(
    connections.map(({ slug }) => [slug, integrationSlugs.includes(slug)])
  ) as Record<ConnectionSlug, boolean>;
}

const emptyChoice: ConnectorChoice = { choices: [], inUse: null, isFollowingDefault: true };

export async function loadConnections(api: Api): Promise<{
  connections: Record<ConnectionSlug, boolean>;
  connectorChoices: Record<ConnectionSlug, ConnectorChoice>;
}> {
  try {
    const [{ connectors }, picks] = await Promise.all([
      api.connection.connector.list({}),
      readConnectorPicks(api)
    ]);
    return {
      connections: readConnections(connectors.map((connector) => connector.integrationSlug)),
      connectorChoices: buildConnectorChoices(connectors, picks)
    };
  } catch {
    return {
      connections: readConnections([]),
      connectorChoices: { hubspot: emptyChoice, salesforce: emptyChoice, slack: emptyChoice }
    };
  }
}

/** The workspace's home in Cargo's web app. */
export function buildWorkspaceURL(workspaceUuid: string): string {
  return `${cargoAppURL}/workspaces/${workspaceUuid}`;
}

export function buildConnectURL(workspaceUuid: string): string {
  return `${buildWorkspaceURL(workspaceUuid)}/settings/connectors`;
}
