'use server';

import { connectorPickBody } from '../../lib/validators';
import type { ConnectionSlug, ConnectorChoice, ServerActionResult } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

/** Picks the connector Tiltly uses for a tool, or null to follow the workspace's default. */
export async function pickConnector(
  input: unknown
): Promise<ServerActionResult<Record<ConnectionSlug, ConnectorChoice>>> {
  const parsed = parseActionInput(connectorPickBody, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.pickConnector(parsed.input.slug, parsed.input.connectorUuid),
    messages: { success: 'Connector saved.', missing: 'We could not save the connector.' },
    refreshesPage: false
  });
}
