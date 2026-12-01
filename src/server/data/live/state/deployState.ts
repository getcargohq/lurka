import 'server-only';
import type { Api } from '@cargo-ai/api';
import { normalizeError } from '../../../../lib/errors';
import type { DeployResult, StateSession } from '../../../../types';
import { waitForSystemOfRecord } from '../../../cargo/waitForSystemOfRecord';
import { runDeploy } from './runDeploy';
import { ensureState, getStateRecord, writeStateRecord } from './stateRecord';

/** Computed from the project files when the app builds (next.config.ts). */
const STATE_VERSION =
  process.env.LURKA_STATE_VERSION !== undefined ? process.env.LURKA_STATE_VERSION : '';

/** Deploys under way, by workspace: pages opened together share one. */
const UPDATES_IN_FLIGHT = new Map<string, Promise<DeployResult>>();

/** Whether Lurka was ever deployed in the workspace. A record without a version has not finished. */
export async function isStateDeployed(api: Api): Promise<boolean> {
  const record = await getStateRecord(api);
  return record !== null && record.version !== '';
}

/** Brings the workspace to this version of the app, unless it is there already. */
export async function updateState(session: StateSession): Promise<DeployResult | null> {
  if ((await isStateCurrent(session)) === true) return null;
  const inFlight = UPDATES_IN_FLIGHT.get(session.workspaceUuid);
  if (inFlight !== undefined) return inFlight;
  const update = deployState(session).finally(() =>
    UPDATES_IN_FLIGHT.delete(session.workspaceUuid)
  );
  UPDATES_IN_FLIGHT.set(session.workspaceUuid, update);
  return update;
}

/**
 * Creates or updates the workspace's Lurka model, the way
 * `cargo-ai project deploy --prune` does, then records the version deployed.
 */
export async function deployState(session: StateSession): Promise<DeployResult> {
  // The model needs the workspace's system of record: a new workspace gets it about a minute in.
  try {
    await waitForSystemOfRecord(session.api, session.workspaceUuid);
  } catch (error) {
    return { isDeployed: false, error: normalizeError(error) };
  }
  const record = await ensureState(session.api, session.workspaceUuid);
  const outcome = await runDeploy({
    root: process.cwd(),
    apiURL: session.apiURL,
    accessToken: session.accessToken,
    workspaceUuid: session.workspaceUuid,
    stateUuid: record.stateUuid
  });
  if (outcome.isDeployed === true) {
    await writeStateRecord(session.api, { stateUuid: record.stateUuid, version: STATE_VERSION });
  }
  return outcome;
}

/** Whether the workspace has the model this version of the app declares. */
async function isStateCurrent(session: StateSession): Promise<boolean> {
  const record = await getStateRecord(session.api);
  return record !== null && record.version === STATE_VERSION;
}
