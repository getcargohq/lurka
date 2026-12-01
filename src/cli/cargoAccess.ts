import { type Api, buildApi } from '@cargo-ai/api';
import { loadCredentials, loadProjectEnv, resolveAuth } from '@cargo-ai/cdk/cli';
import { CLI_VERSION } from './version';

export const SIGNED_OUT_MESSAGE = [
  'No Cargo account found. Either:',
  '- sign in once with: npx cargo-ai login',
  '- or set CARGO_API_TOKEN (and CARGO_WORKSPACE_UUID when the token reaches several workspaces).',
  'Lurka runs on your own Cargo account and credits.'
].join('\n');

/**
 * The user's Cargo account, found the way `cargo-ai` finds it: `CARGO_API_TOKEN` (with
 * `CARGO_WORKSPACE_UUID` and `CARGO_BASE_URL`) from the environment or a project `.env`, else the
 * session `cargo-ai login` saved, renewed before it expires. Null when there is neither.
 */
export function openCargoApi(): Api | null {
  loadProjectEnv();
  const auth = resolveAuth(process.env, loadCredentials());
  if (auth.getAccessToken === undefined) return null;
  return buildApi({
    baseUrl: auth.baseUrl,
    workspaceUuid: auth.workspaceUuid,
    getAccessToken: auth.getAccessToken,
    retryOnUnauthorized: true,
    origin: { name: 'lurka-cli', version: CLI_VERSION }
  });
}
