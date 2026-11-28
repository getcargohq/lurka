import 'server-only';
import type { Api } from '@cargo-ai/api';
import { connections } from '../../../../lib/connections';
import type { ConnectionSlug, ConnectorChoice } from '../../../../types';
import { RequestProblemError } from '../errors';

// Which connector Tiltly uses for each tool, when not the workspace's default.
const connectorPicksKey = 'connectorPicks';

type WorkspaceConnector = {
  uuid: string;
  name: string;
  integrationSlug: string;
  isDefault: boolean;
};

export type ConnectorPicks = Partial<Record<ConnectionSlug, string>>;

export async function readConnectorPicks(api: Api): Promise<ConnectorPicks> {
  const value = await api.oauth.meta.get(connectorPicksKey);
  if (typeof value !== 'object' || value === null) return {};
  const picks: ConnectorPicks = {};
  for (const { slug } of connections) {
    const uuid = (value as Record<string, unknown>)[slug];
    if (typeof uuid === 'string' && uuid !== '') picks[slug] = uuid;
  }
  return picks;
}

/** The picks whose connector is still in the workspace, under the integration it was picked for. */
export function keepPicksInWorkspace(
  connectors: WorkspaceConnector[],
  picks: ConnectorPicks
): ConnectorPicks {
  const kept: ConnectorPicks = {};
  for (const { slug } of connections) {
    const isInWorkspace = connectors.some(
      (connector) => connector.uuid === picks[slug] && connector.integrationSlug === slug
    );
    if (isInWorkspace === true) kept[slug] = picks[slug];
  }
  return kept;
}

/** The picks the deploy uses: those whose connector is still in the workspace. */
export async function readPicksInWorkspace(api: Api): Promise<ConnectorPicks> {
  const [{ connectors }, picks] = await Promise.all([
    api.connection.connector.list({}),
    readConnectorPicks(api)
  ]);
  return keepPicksInWorkspace(connectors, picks);
}

async function writeConnectorPick(
  api: Api,
  payload: { slug: ConnectionSlug; connectorUuid: string | null }
): Promise<void> {
  const picks = await readConnectorPicks(api);
  const { [payload.slug]: _previous, ...others } = picks;
  await api.oauth.meta.set({
    key: connectorPicksKey,
    value:
      payload.connectorUuid !== null ? { ...others, [payload.slug]: payload.connectorUuid } : others
  });
}

/**
 * For each tool, the connectors to pick from and the one in use: the pick while
 * it is still in the workspace, else the workspace's default, else the first.
 */
export function buildConnectorChoices(
  connectors: WorkspaceConnector[],
  picks: ConnectorPicks
): Record<ConnectionSlug, ConnectorChoice> {
  return Object.fromEntries(
    connections.map(({ slug }) => {
      const choices = connectors
        .filter((connector) => connector.integrationSlug === slug)
        .map(({ uuid, name, isDefault }) => ({ uuid, name, isDefault }));
      const picked = choices.find((choice) => choice.uuid === picks[slug]);
      const fallback = choices.find((choice) => choice.isDefault === true);
      const inUse = picked !== undefined ? picked : fallback !== undefined ? fallback : choices[0];
      return [
        slug,
        {
          choices,
          inUse: inUse !== undefined ? { uuid: inUse.uuid, name: inUse.name } : null,
          isFollowingDefault: picked === undefined
        }
      ];
    })
  ) as Record<ConnectionSlug, ConnectorChoice>;
}

/** The connector Tiltly uses for one tool, or null when the workspace has none. */
export async function readConnectorInUse(
  api: Api,
  slug: ConnectionSlug
): Promise<{ uuid: string; name: string } | null> {
  const [{ connectors }, picks] = await Promise.all([
    api.connection.connector.list({}),
    readConnectorPicks(api)
  ]);
  return buildConnectorChoices(connectors, picks)[slug].inUse;
}

export function createConnectorPicks(api: Api) {
  return {
    pickConnector: async (
      slug: ConnectionSlug,
      connectorUuid: string | null
    ): Promise<Record<ConnectionSlug, ConnectorChoice>> => {
      const { connectors } = await api.connection.connector.list({});
      const isInWorkspace = connectors.some(
        (connector) => connector.uuid === connectorUuid && connector.integrationSlug === slug
      );
      if (connectorUuid !== null && isInWorkspace === false) {
        throw new RequestProblemError('That connector is not in this workspace.');
      }
      await writeConnectorPick(api, { slug, connectorUuid });
      return buildConnectorChoices(connectors, await readConnectorPicks(api));
    }
  };
}
