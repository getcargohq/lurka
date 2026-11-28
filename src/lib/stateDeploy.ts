/**
 * How the app hands a deploy to `cargo/deploy/deployFromApp.ts`, which it runs in a child
 * process: these variables in, one outcome line out.
 */
export const deployVariables = {
  apiURL: 'REALREACH_DEPLOY_API_URL',
  accessToken: 'REALREACH_DEPLOY_ACCESS_TOKEN',
  workspaceUuid: 'REALREACH_DEPLOY_WORKSPACE_UUID',
  stateUuid: 'REALREACH_DEPLOY_STATE_UUID'
} as const;

export type DeployOutcome =
  | { isDeployed: true; created: number; updated: number; removed: number; started: number }
  | { isDeployed: false; error: string };

/** The outcome is the last line the deploy writes, whatever the CDK printed before it. */
export function parseDeployOutcome(output: string): DeployOutcome | null {
  const lines = output.trim().split('\n');
  const lastLine = lines[lines.length - 1];
  try {
    const parsed = JSON.parse(lastLine) as Record<string, unknown>;
    if (parsed.isDeployed === true || parsed.isDeployed === false) {
      return parsed as DeployOutcome;
    }
    return null;
  } catch {
    return null;
  }
}
