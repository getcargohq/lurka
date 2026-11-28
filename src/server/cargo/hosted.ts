import 'server-only';
import { type Api, buildApi } from '@cargo-ai/api';
import { getCargoApiURL, getHostedToken, getHostedWorkspaceUuid } from './settings';

/** The hosted workspace public pages read posts in, or undefined when no token is set. */
export function buildHostedApi(): Api | undefined {
  const accessToken = getHostedToken();
  if (accessToken === undefined) return undefined;
  return buildApi({
    baseUrl: getCargoApiURL(),
    accessToken,
    workspaceUuid: getHostedWorkspaceUuid(),
    origin: { name: 'realreach', version: '0.1.0' }
  });
}
