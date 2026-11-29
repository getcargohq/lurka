import type { DeployOutcome } from '../types';
import { parseJSON } from './json';
import { zodDeployOutcome } from './validators';

/**
 * How the app hands a deploy to `cargo/deploy/deployFromApp.ts`, which it runs in a child
 * process: these variables in, one outcome line out.
 */
export const deployVariables = {
  apiURL: 'LURKA_DEPLOY_API_URL',
  accessToken: 'LURKA_DEPLOY_ACCESS_TOKEN',
  workspaceUuid: 'LURKA_DEPLOY_WORKSPACE_UUID',
  stateUuid: 'LURKA_DEPLOY_STATE_UUID'
} as const;

/** The outcome is the last line the deploy writes, whatever the CDK printed before it. */
export function parseDeployOutcome(output: string): DeployOutcome | null {
  const lines = output.trim().split('\n');
  const parsed = zodDeployOutcome.safeParse(parseJSON(lines[lines.length - 1]));
  return parsed.success === true ? parsed.data : null;
}
