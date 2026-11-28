import 'server-only';
import { type Api, buildApi } from '@cargo-ai/api';
import { readCargoApiURL } from './settings';

const origin = { name: 'realreach', version: '0.1.0' };

export function buildCargoApi(accessToken: string, workspaceUuid: string | undefined): Api {
  return buildApi({
    baseUrl: readCargoApiURL(),
    accessToken,
    workspaceUuid,
    origin
  });
}
