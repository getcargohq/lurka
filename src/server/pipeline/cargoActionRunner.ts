import 'server-only';
import type { Api, Orchestration } from '@cargo-ai/api';
import { ACTION_CONFIG } from '../../lib/lurkaConfig';
import { zodExecutedRun } from '../../lib/validators';
import type { ActionRunner } from './pipeline.types';

const MISSING_X_CONNECTOR_MESSAGE =
  'This workspace has no X connector yet. Connect X in Cargo, then check the post again.';

/** Integrations that cannot run without a connector of the workspace's own. */
const INTEGRATIONS_NEEDING_CONNECTOR = ['x'];

const TIMED_OUT = Symbol('timedOut');

/**
 * Runs connector actions and preset tools through the Cargo API, the call
 * `cargo-ai orchestration action execute --wait-until-finished` makes, and adds up the
 * credits Cargo reports. Connectors are looked up by integration slug once per runner.
 */
export function createCargoActionRunner(api: Api): ActionRunner {
  const state: { connectors: Promise<{ uuid: string; slug: string }[]> | null; credits: number } = {
    connectors: null,
    credits: 0
  };

  const findConnectorUuid = async (integrationSlug: string): Promise<string | undefined> => {
    if (state.connectors === null) {
      state.connectors = api.connection.connector.list({}).then((result) =>
        result.connectors.map((connector) => ({
          uuid: connector.uuid,
          slug: connector.integrationSlug
        }))
      );
    }
    const found = (await state.connectors).find((connector) => connector.slug === integrationSlug);
    return found !== undefined ? found.uuid : undefined;
  };

  const execute = async (
    action: Orchestration.Action,
    data: Record<string, unknown>,
    name: string,
    timeoutMilliseconds: number,
    retries: number
  ): Promise<Record<string, unknown>> => {
    const answer = await withTimeout(
      api.orchestration.action.execute({ action, data, waitUntilFinished: true }),
      timeoutMilliseconds
    );
    if (answer === TIMED_OUT) {
      if (retries > 0) {
        console.warn(`${name} gave no answer in ${timeoutMilliseconds} ms; trying again.`);
        return execute(action, data, name, timeoutMilliseconds, retries - 1);
      }
      throw new Error(`${name} gave no answer in ${Math.round(timeoutMilliseconds / 1000)} s.`);
    }
    const result = zodExecutedRun.parse(answer);
    state.credits += result.run.executions.reduce(
      (sum, execution) =>
        sum + (execution.creditsUsedCount !== null ? execution.creditsUsedCount : 0),
      0
    );
    if (result.run.status !== 'success') {
      const reason = result.run.errorMessage !== null ? result.run.errorMessage : result.run.status;
      throw new Error(`${name} did not finish: ${reason}`);
    }
    return result.runContext;
  };

  const runConnector = async (
    integrationSlug: string,
    actionSlug: string,
    data: Record<string, unknown>,
    retries: number
  ): Promise<unknown> => {
    const connectorUuid = await findConnectorUuid(integrationSlug);
    if (
      connectorUuid === undefined &&
      INTEGRATIONS_NEEDING_CONNECTOR.includes(integrationSlug) === true
    ) {
      throw new Error(MISSING_X_CONNECTOR_MESSAGE);
    }
    const runContext = await execute(
      connectorUuid !== undefined
        ? { kind: 'connector', integrationSlug, connectorUuid, actionSlug }
        : { kind: 'connector', integrationSlug, actionSlug },
      data,
      `${integrationSlug}.${actionSlug}`,
      ACTION_CONFIG.connectorTimeoutMilliseconds,
      retries
    );
    return runContext.action;
  };

  return {
    runConnector: (integrationSlug, actionSlug, data) =>
      runConnector(integrationSlug, actionSlug, data, ACTION_CONFIG.connectorRetries),
    runConnectorOnce: (integrationSlug, actionSlug, data) =>
      runConnector(integrationSlug, actionSlug, data, 0),
    runAutocomplete: async (integrationSlug, slug) => {
      const connectorUuid = await findConnectorUuid(integrationSlug);
      if (connectorUuid === undefined) {
        throw new Error(
          `This workspace has no ${integrationSlug} connector to look ${slug} up in.`
        );
      }
      const answer = await api.connection.connector.autocomplete({
        connectorUuid,
        slug,
        params: {}
      });
      return answer.results;
    },
    runTool: (templateSlug, data) =>
      execute(
        { kind: 'tool', templateSlug },
        data,
        templateSlug,
        ACTION_CONFIG.toolTimeoutMilliseconds,
        0
      ),
    getCreditsUsed: () => Math.round(state.credits * 1000) / 1000
  };
}

/** The promise's value, or `timedOut` when it takes longer than `milliseconds`. */
function withTimeout<Value>(
  promise: Promise<Value>,
  milliseconds: number
): Promise<Value | typeof TIMED_OUT> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(TIMED_OUT), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
