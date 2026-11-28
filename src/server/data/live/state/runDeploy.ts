import 'server-only';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import {
  type DeployOutcome,
  deployVariables,
  parseDeployOutcome
} from '../../../../lib/stateDeploy';

type DeployRequest = {
  root: string;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  stateUuid: string;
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
  const folder = await mkdtemp(join(tmpdir(), 'realreach-deploy-'));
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
        [deployVariables.apiURL]: request.apiURL,
        [deployVariables.accessToken]: request.accessToken,
        [deployVariables.workspaceUuid]: request.workspaceUuid,
        [deployVariables.stateUuid]: request.stateUuid
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: timeoutMilliseconds
    });
    const outputs = { standard: '', error: '' };
    child.stdout.on('data', (chunk: Buffer) => {
      outputs.standard += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      outputs.error += chunk.toString();
    });
    child.on('error', (error) => resolveOutcome({ isDeployed: false, error: error.message }));
    child.on('close', () => {
      const outcome = parseDeployOutcome(outputs.standard);
      if (outcome !== null) {
        resolveOutcome(outcome);
        return;
      }
      const errorLines = outputs.error.trim().split('\n');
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
