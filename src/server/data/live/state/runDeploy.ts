import 'server-only';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import {
  type DeployOutcome,
  deployVariables,
  readDeployOutcome
} from '../../../../lib/stateDeploy';
import type { WorkspaceSnapshot } from '../../../../types';

type DeployRequest = {
  root: string;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  stateUuid: string;
  workspace: WorkspaceSnapshot;
  /** `TILTLY_APP_URL`, `TILTLY_CRM` and the rest of what infra/ reads. */
  settings: Record<string, string>;
};

const deployScript = 'cargo/deploy/deployFromApp.ts';
const timeoutMilliseconds = 4 * 60 * 1000;

// The CLI's own files are a deployment's, not the app's: the app keeps its state in the meta.
const skippedFiles = new Set([
  'cargo.state.json',
  'cargo.state.cache.json',
  'cargo.state.audit.jsonl',
  'node_modules'
]);

/**
 * A copy of the project in a temporary folder: the CDK writes beside the resource files while
 * it loads them, and the folder the app is served from may be read-only. The app's
 * node_modules are linked in, so the copy resolves its packages as the original does.
 */
async function copyRoot(root: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 'tiltly-deploy-'));
  const keep = (source: string) => skippedFiles.has(basename(source)) === false;
  await Promise.all([
    cp(join(root, 'cargo'), join(folder, 'cargo'), { recursive: true, filter: keep }),
    cp(join(root, 'src'), join(folder, 'src'), { recursive: true }),
    cp(join(root, 'package.json'), join(folder, 'package.json')),
    cp(join(root, 'tsconfig.json'), join(folder, 'tsconfig.json')),
    symlink(join(root, 'node_modules'), join(folder, 'node_modules'), 'dir')
  ]);
  return folder;
}

function runScript(folder: string, request: DeployRequest): Promise<DeployOutcome> {
  return new Promise((resolveOutcome) => {
    const child = spawn(process.execPath, ['--import', 'tsx', join(folder, deployScript)], {
      cwd: join(folder, 'cargo'),
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NODE_ENV: process.env.NODE_ENV,
        ...request.settings,
        [deployVariables.apiURL]: request.apiURL,
        [deployVariables.accessToken]: request.accessToken,
        [deployVariables.workspaceUuid]: request.workspaceUuid,
        [deployVariables.stateUuid]: request.stateUuid,
        [deployVariables.workspace]: JSON.stringify(request.workspace)
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: timeoutMilliseconds
    });
    let output = '';
    let errorOutput = '';
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      errorOutput += chunk.toString();
    });
    child.on('error', (error) => resolveOutcome({ isDeployed: false, error: error.message }));
    child.on('close', () => {
      const outcome = readDeployOutcome(output);
      if (outcome !== null) {
        resolveOutcome(outcome);
        return;
      }
      const errorLines = errorOutput.trim().split('\n');
      const lastError = errorLines[errorLines.length - 1];
      resolveOutcome({
        isDeployed: false,
        error: lastError !== '' ? lastError : 'The deploy stopped.'
      });
    });
  });
}

/** Deploys the project into the workspace in a process of its own, then cleans up after it. */
export async function runDeploy(request: DeployRequest): Promise<DeployOutcome> {
  const folder = await copyRoot(request.root);
  try {
    return await runScript(folder, request);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
