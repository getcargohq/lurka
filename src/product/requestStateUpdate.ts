import type { DeployOutcome } from '@/lib/stateDeploy';

/** Asks the app to bring the workspace to its version. Null when it was there already. */
export async function requestStateUpdate(): Promise<DeployOutcome | null> {
  const response = await fetch('/api/state/update', { method: 'POST' });
  if (response.ok === false) {
    return { isDeployed: false, error: `The update answered ${response.status}.` };
  }
  return (await response.json()) as DeployOutcome | null;
}
