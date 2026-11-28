import 'server-only';
import { createHash } from 'node:crypto';
import type { Api } from '@cargo-ai/api';
import type { DeployOutcome } from '../../../../lib/stateDeploy';
import { type ConnectorPicks, readPicksInWorkspace } from '../connectors/connectorPicks';
import { modelSlugs } from '../queries/columns';
import { runDeploy } from './runDeploy';
import { ensureState, readStateRecord, writeStateRecord } from './stateRecord';
import { readWorkspaceSnapshot } from './workspaceSnapshot';

export type StateSession = {
  api: Api;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  appURL: string | undefined;
};

/** The settings infra/ reads, from the app's own environment. The app's URL is always known. */
function chooseDeploySettings(appURL: string | undefined): Record<string, string> {
  const settings: Record<string, string> = {};
  for (const name of ['TILTLY_CRM', 'TILTLY_APP_URL']) {
    const value = process.env[name];
    if (value !== undefined && value !== '') settings[name] = value;
  }
  if (settings.TILTLY_APP_URL === undefined && appURL !== undefined) {
    settings.TILTLY_APP_URL = appURL;
  }
  return settings;
}

/** Computed from the project files when the app builds (next.config.ts). */
const filesVersion =
  process.env.TILTLY_STATE_VERSION !== undefined ? process.env.TILTLY_STATE_VERSION : '';

/**
 * The files, the settings and the connector picks together decide what a
 * deploy declares, so all three make the version: a new pick redeploys, and so
 * does removing a picked connector in Cargo, which drops its pick.
 */
function chooseStateVersion(settings: Record<string, string>, picks: ConnectorPicks): string {
  const settingsHash = createHash('sha256')
    .update(JSON.stringify({ settings, picks }))
    .digest('hex');
  return `${filesVersion}.${settingsHash.slice(0, 8)}`;
}

/** Whether the workspace has the models and tools this version of the app declares. */
export async function isStateCurrent(session: StateSession): Promise<boolean> {
  const [record, picks] = await Promise.all([
    readStateRecord(session.api),
    readPicksInWorkspace(session.api)
  ]);
  return (
    record !== null &&
    record.version === chooseStateVersion(chooseDeploySettings(session.appURL), picks)
  );
}

/**
 * Whether Tiltly was ever deployed in the workspace, at any version. A
 * record without a version is a first deploy that has not finished.
 */
export async function isStateDeployed(api: Api): Promise<boolean> {
  const record = await readStateRecord(api);
  return record !== null && record.version !== '';
}

/**
 * Whether the workspace is behind this version of the app in a way pages can't
 * work around: a model this version reads is not deployed yet. Any other
 * difference updates in the background while the product stays open.
 */
export async function isStateMissingModels(session: StateSession): Promise<boolean> {
  if ((await isStateCurrent(session)) === true) return false;
  const { models } = await session.api.storage.model.all();
  const deployedSlugs = new Set(models.map((model) => model.slug));
  return Object.values(modelSlugs).some((slug) => deployedSlugs.has(slug) === false);
}

/** Deploys under way, by workspace: pages opened together share one. */
const updatesInFlight = new Map<string, Promise<DeployOutcome>>();

/** Brings the workspace to this version of the app, unless it is there already. */
export async function updateState(session: StateSession): Promise<DeployOutcome | null> {
  if ((await isStateCurrent(session)) === true) return null;
  const inFlight = updatesInFlight.get(session.workspaceUuid);
  if (inFlight !== undefined) {
    // It may have started before a change this request expects, such as a new pick: check again.
    return inFlight.then(() => updateState(session));
  }
  const update = deployState(session).finally(() => updatesInFlight.delete(session.workspaceUuid));
  updatesInFlight.set(session.workspaceUuid, update);
  return update;
}

/**
 * Creates or updates the workspace's Tiltly models and tools, the way
 * `cargo-ai project deploy --prune` does, then records the version deployed.
 */
export async function deployState(session: StateSession): Promise<DeployOutcome> {
  const [record, workspace] = await Promise.all([
    ensureState(session.api, session.workspaceUuid),
    readWorkspaceSnapshot(session.api)
  ]);
  const settings = chooseDeploySettings(session.appURL);
  const outcome = await runDeploy({
    root: process.cwd(),
    apiURL: session.apiURL,
    accessToken: session.accessToken,
    workspaceUuid: session.workspaceUuid,
    stateUuid: record.stateUuid,
    workspace,
    settings
  });
  if (outcome.isDeployed === true) {
    await writeStateRecord(session.api, {
      stateUuid: record.stateUuid,
      version: chooseStateVersion(settings, workspace.connectorPicks)
    });
  }
  return outcome;
}
