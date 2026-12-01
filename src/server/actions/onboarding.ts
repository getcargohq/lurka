'use server';

import { normalizeError } from '../../lib/errors';
import { zodWorkspaceNameInput } from '../../lib/validators';
import type {
  ChosenWorkspace,
  CreatedWorkspace,
  DeployResult,
  ListedWorkspaces
} from '../../types';
import { buildCargoApi } from '../cargo/client';
import { buildStateSession, getCurrent } from '../cargo/current';
import { selectWorkspace } from '../cargo/selection';
import { isWorkspaceMember, searchUserWorkspaces } from '../cargo/workspaces';
import { deployState, isStateDeployed } from '../data/live/state/deployState';
import { recordLoopEvent } from '../loopStats';
import { parseActionInput } from './parseActionInput';

const NOT_SIGNED_IN: DeployResult = { isDeployed: false, error: 'Sign in and pick a workspace.' };

/** The workspaces the signed-in person may open Lurka in, and the one picked. */
export async function listWorkspaces(search: string): Promise<ListedWorkspaces> {
  const current = await getCurrent();
  if (current.outcome !== 'notPicked' && current.outcome !== 'picked') {
    return { outcome: 'signedOut' };
  }
  const page = await searchUserWorkspaces(buildCargoApi(current.accessToken, undefined), search);
  return {
    outcome: 'listed',
    selectedUuid: current.outcome === 'picked' ? current.session.workspaceUuid : undefined,
    ...page
  };
}

/** Picks the workspace, and says whether Lurka was deployed in it already. */
export async function chooseWorkspace(workspaceUuid: string): Promise<ChosenWorkspace> {
  const current = await getCurrent();
  if (current.outcome !== 'notPicked' && current.outcome !== 'picked')
    return { outcome: 'refused' };
  const session = buildStateSession(current.accessToken, workspaceUuid);
  if ((await isWorkspaceMember(session.api)) === false) return { outcome: 'refused' };
  await selectWorkspace(workspaceUuid);
  await recordLoopEvent('workspaceChosen');
  return { outcome: 'chosen', isDeployed: await isStateDeployed(session.api) };
}

/** A new Cargo workspace on Cargo's normal plan, as in Olna, for someone without one. */
export async function createWorkspace(name: unknown): Promise<CreatedWorkspace> {
  const parsed = parseActionInput(zodWorkspaceNameInput, name);
  if (parsed.outcome === 'notParsed')
    return { outcome: 'refused', message: parsed.failure.message };
  const current = await getCurrent();
  if (current.outcome !== 'notPicked' && current.outcome !== 'picked') {
    return { outcome: 'refused', message: 'Your session ended. Sign in again.' };
  }
  try {
    const { workspace } = await buildCargoApi(
      current.accessToken,
      undefined
    ).workspaceManagement.workspace.create({ name: parsed.input });
    return { outcome: 'created', uuid: workspace.uuid };
  } catch (error) {
    // Cargo says why, as in Olna: a name it refused, or the free plan's workspace limit.
    return { outcome: 'refused', message: normalizeError(error) };
  }
}

/** Adds the model Lurka needs to the picked workspace. */
export async function setUpWorkspace(): Promise<DeployResult> {
  const current = await getCurrent();
  if (current.outcome !== 'picked') return NOT_SIGNED_IN;
  return deployState(current.session);
}
