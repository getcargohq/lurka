// The app runs this in a child process to deploy the project into the workspace someone picked:
// the CDK loads infra/ once per process, so each deploy gets its own. It does what
// `cargo-ai project deploy --prune` does, against the state the app keeps in its meta.
import { fileURLToPath } from 'node:url';
import { buildApi } from '@cargo-ai/api';
import {
  apply,
  cloudStateBackend,
  compileExecutions,
  compileProject,
  deployExecutions,
  emptyState,
  liveExecutions,
  liveExecutors,
  liveReaders,
  loadResourcesCollecting,
  removeResources
} from '@cargo-ai/cdk/deploy';
import { DEPLOY_VARIABLES } from '../../src/lib/stateDeploy';
import type { DeployResult } from '../../src/types';

function getVariable(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') throw new Error(`${name} is not set.`);
  return value;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function deployState(): Promise<DeployResult> {
  const workspaceUuid = getVariable(DEPLOY_VARIABLES.workspaceUuid);
  const api = buildApi({
    baseUrl: getVariable(DEPLOY_VARIABLES.apiURL),
    accessToken: getVariable(DEPLOY_VARIABLES.accessToken),
    workspaceUuid,
    origin: { name: 'lurka', version: '0.1.0' }
  });
  const root = fileURLToPath(new URL('../infra', import.meta.url));
  const backend = cloudStateBackend({
    api,
    stateUuid: getVariable(DEPLOY_VARIABLES.stateUuid),
    root
  });
  const lease = await backend.acquireLock('deploy');
  try {
    const prior = await backend.read();
    if (prior !== undefined && prior.workspaceUuid !== workspaceUuid) {
      throw new Error(`This state belongs to workspace ${prior.workspaceUuid}.`);
    }
    const loaded = await loadResourcesCollecting(root);
    if (loaded.errors.length > 0) {
      throw new Error(loaded.errors.map((error) => `${error.file}: ${error.message}`).join('; '));
    }
    const state = prior !== undefined ? prior : emptyState(workspaceUuid);
    const compiled = await compileProject({
      nodes: loaded.nodes,
      projectDir: root,
      state,
      envPolicy: 'error',
      getConnection: backend.getConnection
    });
    if (compiled.errors.length > 0) {
      throw new Error(compiled.errors.map((error) => `${error.id}: ${error.message}`).join('; '));
    }
    await backend.snapshot();
    const applied = await apply(
      { nodes: compiled.nodes, state },
      liveExecutors(api),
      (next) => backend.write(next),
      liveReaders(api)
    );
    // The app owns every resource in its state, so what the code no longer declares goes.
    const removedIDs = compiled.plan
      .filter((entry) => entry.change === 'delete')
      .map((entry) => entry.id);
    const removed =
      removedIDs.length > 0
        ? await removeResources(root, api, removedIDs, backend)
        : { removed: [], released: [] };
    const pending = compileExecutions(loaded.executions, applied.state).filter(
      (entry) => entry.status === 'pending'
    );
    const executions =
      pending.length > 0
        ? await deployExecutions({
            nodes: loaded.executions,
            appliedState: applied.state,
            backend,
            executions: liveExecutions(api)
          })
        : [];
    return {
      isDeployed: true,
      created: applied.applied.filter((entry) => entry.change === 'create').length,
      updated: applied.applied.filter((entry) => entry.change === 'update').length,
      removed: removed.removed.length,
      started: executions.filter((execution) => execution.status === 'started').length
    };
  } finally {
    await lease.release();
  }
}

const outcome = await deployState().catch(
  (error: unknown): DeployResult => ({ isDeployed: false, error: describe(error) })
);
process.stdout.write(`\n${JSON.stringify(outcome)}\n`);
process.exitCode = outcome.isDeployed === true ? 0 : 1;
