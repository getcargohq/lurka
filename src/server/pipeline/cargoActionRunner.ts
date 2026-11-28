import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { ActionRunner } from './pipeline.types';

export const missingXConnectorMessage =
  'This workspace has no X connector yet. Connect X in Cargo, then read the post again.';

/** Integrations that cannot run without a connector of the workspace's own. */
const integrationsNeedingConnector = new Set(['x']);

type ExecuteResult = {
  run: { status: string; errorMessage?: string | null };
  runContext?: Record<string, unknown>;
};

function describeFailure(actionName: string, result: ExecuteResult): string {
  const reason =
    result.run.errorMessage !== undefined && result.run.errorMessage !== null
      ? result.run.errorMessage
      : result.run.status;
  return `${actionName} did not finish: ${reason}`;
}

/**
 * Runs connector actions and preset tools through the Cargo API, the same call
 * `cargo-ai orchestration action execute --wait-until-finished` makes. The connector is
 * looked up by integration slug once per runner, never hardcoded.
 */
export function createCargoActionRunner(api: Api): ActionRunner {
  let connectors: Promise<Map<string, string>> | undefined;

  const findConnectorUuid = async (integrationSlug: string): Promise<string | undefined> => {
    if (connectors === undefined) {
      connectors = api.connection.connector.list({}).then((result) => {
        const bySlug = new Map<string, string>();
        for (const connector of result.connectors) {
          if (bySlug.has(connector.integrationSlug) === false) {
            bySlug.set(connector.integrationSlug, connector.uuid);
          }
        }
        return bySlug;
      });
    }
    return (await connectors).get(integrationSlug);
  };

  return {
    runConnector: async (integrationSlug, actionSlug, data) => {
      const connectorUuid = await findConnectorUuid(integrationSlug);
      if (
        connectorUuid === undefined &&
        integrationsNeedingConnector.has(integrationSlug) === true
      ) {
        throw new Error(missingXConnectorMessage);
      }
      const result = (await api.orchestration.action.execute({
        action:
          connectorUuid !== undefined
            ? { kind: 'connector', integrationSlug, connectorUuid, actionSlug }
            : { kind: 'connector', integrationSlug, actionSlug },
        data,
        waitUntilFinished: true
      })) as ExecuteResult;
      if (result.run.status !== 'success') {
        throw new Error(describeFailure(`${integrationSlug}.${actionSlug}`, result));
      }
      return result.runContext !== undefined ? result.runContext.action : undefined;
    },
    runTool: async (templateSlug, data) => {
      const result = (await api.orchestration.action.execute({
        action: { kind: 'tool', templateSlug },
        data,
        waitUntilFinished: true
      })) as ExecuteResult;
      if (result.run.status !== 'success') {
        throw new Error(describeFailure(templateSlug, result));
      }
      return result.runContext;
    }
  };
}
