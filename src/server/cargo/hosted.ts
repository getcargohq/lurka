import 'server-only';
import { type Api, buildApi } from '@cargo-ai/api';
import { readCargoApiURL, readHostedToken, readHostedWorkspaceUuid } from './settings';

/** The hosted workspace public pages read posts in, or undefined when no token is set. */
export function buildHostedApi(): Api | undefined {
  const accessToken = readHostedToken();
  if (accessToken === undefined) return undefined;
  return buildApi({
    baseUrl: readCargoApiURL(),
    accessToken,
    workspaceUuid: readHostedWorkspaceUuid(),
    origin: { name: 'realreach', version: '0.1.0' }
  });
}
