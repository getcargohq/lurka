import type { DeployResult } from '../types';
import { parseJSON } from './json';
import { zodDeployResult } from './validators';

/**
 * How the app hands a deploy to `cargo/deploy/deployFromApp.ts`, which it runs in a child
 * process: these variables in, one outcome line out.
 */
export const DEPLOY_VARIABLES = {
  apiURL: 'LURKA_DEPLOY_API_URL',
  accessToken: 'LURKA_DEPLOY_ACCESS_TOKEN',
  workspaceUuid: 'LURKA_DEPLOY_WORKSPACE_UUID',
  stateUuid: 'LURKA_DEPLOY_STATE_UUID'
} as const;

/** The outcome is the last line the deploy writes, whatever the CDK printed before it. */
export function parseDeployResult(output: string): DeployResult | null {
  const lines = output.trim().split('\n');
  const lastLine = lines[lines.length - 1];
  if (lastLine === undefined) return null;
  const parsed = zodDeployResult.safeParse(parseJSON(lastLine));
  return parsed.success === true ? parsed.data : null;
}
