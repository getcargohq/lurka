import 'server-only';
import { cache } from 'react';
import {
  isStateDeployed,
  isStateMissingModels,
  type StateSession
} from '../data/live/state/deployState';
import { isDemo } from '../mode';
import { getCargoAccessToken } from './auth';
import { buildCargoApi } from './client';
import { getSelectedWorkspaceUuid } from './selection';
import { readAppURL, readCargoApiURL } from './settings';

type Current =
  | { outcome: 'demo' }
  | { outcome: 'signedOut' }
  | { outcome: 'notPicked'; accessToken: string }
  | { outcome: 'picked'; accessToken: string; session: StateSession };

/** What a deploy and the version check need to act in one workspace as the signed-in person. */
export function buildStateSession(accessToken: string, workspaceUuid: string): StateSession {
  return {
    api: buildCargoApi(accessToken, workspaceUuid),
    apiURL: readCargoApiURL(),
    accessToken,
    workspaceUuid,
    appURL: readAppURL()
  };
}

/** Who is signed in and the workspace they picked, once per request. */
export const getCurrent = cache(async (): Promise<Current> => {
  if (isDemo() === true) return { outcome: 'demo' };
  const accessToken = await getCargoAccessToken();
  if (accessToken === undefined) return { outcome: 'signedOut' };
  const workspaceUuid = await getSelectedWorkspaceUuid();
  if (workspaceUuid === undefined) return { outcome: 'notPicked', accessToken };
  return {
    outcome: 'picked',
    accessToken,
    session: buildStateSession(accessToken, workspaceUuid)
  };
});

/**
 * Whether the product can open: a workspace is picked and Realreach is
 * deployed in it. An older version still opens; the app updates it in the
 * background. Demo data always can.
 */
export const isWorkspaceSetUp = cache(async (): Promise<boolean> => {
  const current = await getCurrent();
  if (current.outcome === 'demo') return true;
  if (current.outcome !== 'picked') return false;
  return isStateDeployed(current.session.api);
});

/** Whether pages must wait for the workspace to update before they can read it. */
export const isWorkspaceUpdating = cache(async (): Promise<boolean> => {
  const current = await getCurrent();
  if (current.outcome !== 'picked') return false;
  return isStateMissingModels(current.session);
});
