import 'server-only';
import { type Api, buildApi } from '@cargo-ai/api';
import { getCargoApiURL } from './settings';

const ORIGIN = { name: 'lurka', version: '0.1.0' };

export function buildCargoApi(accessToken: string, workspaceUuid: string | undefined): Api {
  return buildApi({
    baseUrl: getCargoApiURL(),
    accessToken,
    workspaceUuid,
    origin: ORIGIN
  });
}
