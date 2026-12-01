import 'server-only';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { DEPLOY_VARIABLES, parseDeployResult } from '../../../../lib/stateDeploy';
import type { DeployRequest, DeployResult } from '../../../../types';

const DEPLOY_SCRIPT = 'cargo/deploy/deployFromApp.ts';
const TIMEOUT_MILLISECONDS = 4 * 60 * 1000;

// The CLI's own files are a deployment's, not the app's: the app keeps its state in the meta.
const SKIPPED_FILES = [
  'cargo.state.json',
  'cargo.state.cache.json',
  'cargo.state.audit.jsonl',
  'node_modules'
];

/** Deploys the project into the workspace in a process of its own, then cleans up after it. */
export async function runDeploy(request: DeployRequest): Promise<DeployResult> {
  const folder = await copyRoot(request.root);
  try {
    return await runScript(folder, request);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/**
 * A copy of the project in a temporary folder: the CDK writes beside the resource files while
 * it loads them, and the folder the app is served from may be read-only. The app's
 * node_modules are linked in, so the copy resolves its packages as the original does.
 */
async function copyRoot(root: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 'lurka-deploy-'));
  const keep = (source: string) => SKIPPED_FILES.includes(basename(source)) === false;
  await Promise.all([
    cp(join(root, 'cargo'), join(folder, 'cargo'), { recursive: true, filter: keep }),
    cp(join(root, 'src'), join(folder, 'src'), { recursive: true }),
    cp(join(root, 'package.json'), join(folder, 'package.json')),
    cp(join(root, 'tsconfig.json'), join(folder, 'tsconfig.json')),
    symlink(join(root, 'node_modules'), join(folder, 'node_modules'), 'dir')
  ]);
  return folder;
}

function runScript(folder: string, request: DeployRequest): Promise<DeployResult> {
  return new Promise((resolveResult) => {
    const child = spawn(process.execPath, ['--import', 'tsx', join(folder, DEPLOY_SCRIPT)], {
      cwd: join(folder, 'cargo'),
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NODE_ENV: process.env.NODE_ENV,
        [DEPLOY_VARIABLES.apiURL]: request.apiURL,
        [DEPLOY_VARIABLES.accessToken]: request.accessToken,
        [DEPLOY_VARIABLES.workspaceUuid]: request.workspaceUuid,
        [DEPLOY_VARIABLES.stateUuid]: request.stateUuid
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: TIMEOUT_MILLISECONDS
    });
    const outputs = { standard: '', error: '' };
    child.stdout.on('data', (chunk: Buffer) => {
      outputs.standard += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      outputs.error += chunk.toString();
    });
    child.on('error', (error) => resolveResult({ isDeployed: false, error: error.message }));
    child.on('close', () => {
      const outcome = parseDeployResult(outputs.standard);
      if (outcome !== null) {
        resolveResult(outcome);
        return;
      }
      const errorLines = outputs.error.trim().split('\n');
      const lastError = errorLines[errorLines.length - 1];
      resolveResult({
        isDeployed: false,
        error: lastError !== undefined && lastError !== '' ? lastError : 'The deploy stopped.'
      });
    });
  });
}
