import { connectorRef, defineConnector } from '@cargo-ai/cdk';
import type { ConnectionSlug } from '../../src/types';
import { liveWorkspace } from './workspace';

/** The connector picked for a tool in Tiltly, when it is not the workspace's default. */
export function readConnectorPick(integration: ConnectionSlug): string | undefined {
  return liveWorkspace !== null ? liveWorkspace.connectorPicks[integration] : undefined;
}

/**
 * The connector a tool uses: the one picked for it in Tiltly, else the
 * workspace's default. A picked connector stays the workspace's own, so the
 * project only references it and never adopts it. The reference carries its
 * integration, as a defined connector does, so workflows type its actions.
 */
export function defineConnectorInUse<S extends ConnectionSlug>(integration: S) {
  const picked = readConnectorPick(integration);
  return picked !== undefined
    ? { ...connectorRef(picked), integrationSlug: integration }
    : defineConnector(integration, { integration, default: true });
}

export type SlackConnector = ReturnType<typeof defineConnectorInUse<'slack'>>;
