import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { WorkspaceSnapshot } from '../../../../types';
import { keepPicksInWorkspace, readConnectorPicks } from '../connectors/connectorPicks';

/** What the deploy reads about the workspace, read here since the deploy has no CLI to ask. */
export async function readWorkspaceSnapshot(api: Api): Promise<WorkspaceSnapshot> {
  const [{ connectors }, { tools }, picks] = await Promise.all([
    api.connection.connector.list({}),
    api.orchestration.tool.all(),
    readConnectorPicks(api)
  ]);
  return {
    integrationSlugs: connectors.map((connector) => connector.integrationSlug),
    toolTriggers: Object.fromEntries(
      tools.map((tool) => [
        tool.name,
        tool.triggers.map((trigger) => ({
          name: trigger.name,
          cron: trigger.cron,
          data: trigger.data
        }))
      ])
    ),
    connectorPicks: keepPicksInWorkspace(connectors, picks)
  };
}
