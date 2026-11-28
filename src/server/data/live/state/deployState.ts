import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { DeployOutcome } from '../../../../lib/stateDeploy';
import { engagerModelSlug } from '../engagerColumns';
import { runDeploy } from './runDeploy';
import { ensureState, readStateRecord, writeStateRecord } from './stateRecord';

export type StateSession = {
  api: Api;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  appURL: string | undefined;
};

/** Computed from the project files when the app builds (next.config.ts). */
const stateVersion =
  process.env.REALREACH_STATE_VERSION !== undefined ? process.env.REALREACH_STATE_VERSION : '';

/** Whether the workspace has the model this version of the app declares. */
export async function isStateCurrent(session: StateSession): Promise<boolean> {
  const record = await readStateRecord(session.api);
  return record !== null && record.version === stateVersion;
}

/** Whether Realreach was ever deployed in the workspace. A record without a version has not finished. */
export async function isStateDeployed(api: Api): Promise<boolean> {
  const record = await readStateRecord(api);
  return record !== null && record.version !== '';
}

/** Whether pages must wait for an update: the model they write is not deployed yet. */
export async function isStateMissingModels(session: StateSession): Promise<boolean> {
  if ((await isStateCurrent(session)) === true) return false;
  const { models } = await session.api.storage.model.all();
  return models.some((model) => model.slug === engagerModelSlug) === false;
}

/** Deploys under way, by workspace: pages opened together share one. */
const updatesInFlight = new Map<string, Promise<DeployOutcome>>();

/** Brings the workspace to this version of the app, unless it is there already. */
export async function updateState(session: StateSession): Promise<DeployOutcome | null> {
  if ((await isStateCurrent(session)) === true) return null;
  const inFlight = updatesInFlight.get(session.workspaceUuid);
  if (inFlight !== undefined) return inFlight;
  const update = deployState(session).finally(() => updatesInFlight.delete(session.workspaceUuid));
  updatesInFlight.set(session.workspaceUuid, update);
  return update;
}

/**
 * Creates or updates the workspace's Realreach model, the way
 * `cargo-ai project deploy --prune` does, then records the version deployed.
 */
export async function deployState(session: StateSession): Promise<DeployOutcome> {
  const record = await ensureState(session.api, session.workspaceUuid);
  const outcome = await runDeploy({
    root: process.cwd(),
    apiURL: session.apiURL,
    accessToken: session.accessToken,
    workspaceUuid: session.workspaceUuid,
    stateUuid: record.stateUuid
  });
  if (outcome.isDeployed === true) {
    await writeStateRecord(session.api, { stateUuid: record.stateUuid, version: stateVersion });
  }
  return outcome;
}
