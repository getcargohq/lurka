import { execFileSync } from 'node:child_process';
import { deployVariables } from '../../src/lib/stateDeploy';
import type { ToolTriggerSnapshot, WorkspaceSnapshot } from '../../src/types';

const isLiveRun =
  process.argv[2] === 'project' &&
  ['plan', 'deploy'].includes(process.argv[3] !== undefined ? process.argv[3] : '');

function runCli(args: string[]): Record<string, unknown> | null {
  if (isLiveRun === false || process.argv[1] === undefined) return null;
  try {
    const output = execFileSync(process.execPath, [process.argv[1], ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    const lastLine = output.trim().split('\n').at(-1);
    const parsed = JSON.parse(lastLine !== undefined ? lastLine : '') as Record<string, unknown>;
    return 'error' in parsed ? null : parsed;
  } catch {
    return null;
  }
}

type LiveTool = {
  name: string;
  triggers: ToolTriggerSnapshot[];
};

// The app writes the daily list and alert triggers when a rep saves their settings. A deploy
// can't read those settings, so it keeps the triggers the tools already have.
function readToolTriggers(tools: LiveTool[]): Record<string, ToolTriggerSnapshot[]> {
  return Object.fromEntries(
    tools.map((tool) => [
      tool.name,
      tool.triggers.map((trigger) => ({
        name: trigger.name,
        cron: trigger.cron,
        data: trigger.data
      }))
    ])
  );
}

function readWorkspaceFromCli(): WorkspaceSnapshot | null {
  const connectors = runCli(['connection', 'connector', 'list']);
  const tools = runCli(['orchestration', 'tool', 'list']);
  if (connectors === null || tools === null) return null;
  return {
    integrationSlugs: (connectors.connectors as { integrationSlug: string }[]).map(
      (connector) => connector.integrationSlug
    ),
    toolTriggers: readToolTriggers(tools.tools as LiveTool[]),
    // The picks are the app's own, out of the CLI's reach: a CLI deploy uses the defaults.
    connectorPicks: {}
  };
}

// Set when the app deploys this project itself, with the workspace as it read it.
function readWorkspaceFromApp(): WorkspaceSnapshot | null {
  const value = process.env[deployVariables.workspace];
  return value !== undefined && value !== '' ? (JSON.parse(value) as WorkspaceSnapshot) : null;
}

const appWorkspace = readWorkspaceFromApp();

export const liveWorkspace = appWorkspace !== null ? appWorkspace : readWorkspaceFromCli();

if (isLiveRun === true && liveWorkspace === null) {
  throw new Error(
    'Could not read your Cargo workspace to pick the CRM, keep your hiring roles and keep your delivery schedule. Run `cargo-ai whoami` to check you are signed in, then try again.'
  );
}
