import 'server-only';
import { signInMessage } from '../../lib/copy';
import { getCargoAccessToken } from '../cargo/auth';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { getSelectedWorkspaceUuid } from '../cargo/selection';
import { readSessionSecret } from '../cargo/settings';
import { isDemo } from '../mode';
import type { CargoSession } from './client.types';
import { openDemoSession } from './demo/session';
import { openLiveSession } from './live/session';

export async function openCargoSession(): Promise<CargoSession> {
  if (isDemo() === true) return openDemoSession();
  const accessToken = await getCargoAccessToken();
  const cookieSecret = readSessionSecret();
  if (accessToken === undefined || cookieSecret === undefined) {
    throw new AccessRefusedError(401, signInMessage);
  }
  const workspaceUuid = await getSelectedWorkspaceUuid();
  if (workspaceUuid === undefined) throw new WorkspaceNotPickedError();
  return openLiveSession({ accessToken, workspaceUuid, cookieSecret });
}
