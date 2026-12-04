import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { launchPostID, zeroPostID } from '../server/data/fixtures';
import type { CheckEngine, CliEnvironment } from '../types';
import { createFixtureEngine } from './fixtureEngine';
import { runCli } from './runCli';

type Run = {
  exitCode: number;
  stdout: string;
  stderr: string;
  files: Map<string, string>;
  fetched: string[];
};

const FOLDERS: { kept: string } = { kept: '' };

beforeEach(async () => {
  FOLDERS.kept = await mkdtemp(join(tmpdir(), 'lurka-cli-test-'));
});

afterEach(async () => {
  await rm(FOLDERS.kept, { recursive: true, force: true });
});

/** The command over the test fixtures, the way the binary runs it with LURKA_TEST_FIXTURES. */
async function run(
  argv: string[],
  engine: CheckEngine | null = createFixtureEngine()
): Promise<Run> {
  const result: Run = { exitCode: -1, stdout: '', stderr: '', files: new Map(), fetched: [] };
  const environment: CliEnvironment = {
    variables: {},
    output: {
      writeOut: (text) => {
        result.stdout += text;
      },
      writeError: (text) => {
        result.stderr += text;
      },
      writeFile: async (path, content) => {
        result.files.set(path, content);
      }
    },
    openEngine: async () => engine,
    fetchURL: async (url) => {
      result.fetched.push(url);
      throw new TypeError('The tests have no network.');
    },
    keptFolder: FOLDERS.kept,
    workingFolder: '/work'
  };
  result.exitCode = await runCli(argv, environment);
  return result;
}

const LAUNCH_LINK = `https://x.com/sample/status/${launchPostID}`;

describe('npx lurka-ai check over the test fixtures', () => {
  it('without --yes prints the post and the cost, and sorts nobody', async () => {
    const result = await run(['check', LAUNCH_LINK]);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Post by @aureeaubert:');
    expect(result.stdout).toContain(
      '121 people engaged. Sorting them costs about 2.7 to 6.1 credits. Run with --yes to go on.'
    );
    expect(result.stdout).not.toContain('could buy');
    expect(result.files.size).toBe(0);
  });

  it('with --yes prints the buyers warmest first and writes the rest to a CSV', async () => {
    const result = await run(['check', LAUNCH_LINK, '--yes', '--top', '5']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('**121 engaged, 121 sorted, 20 could buy.**');
    const rows = result.stdout.split('\n').filter((line) => /^\| \d+ \|/.test(line));
    expect(rows).toHaveLength(5);
    const warmths = rows.map((row) => Number(row.split('|')[6]));
    expect(warmths).toEqual([...warmths].sort((left, right) => right - left));
    expect(result.stdout).toContain(`The other 15 are in lurka-${launchPostID}.csv.`);
    expect(result.stdout).toContain('Test fixtures save nothing.');
    expect(result.stdout).toContain('Next, try:');
    const csv = result.files.get(`/work/lurka-${launchPostID}.csv`);
    expect(csv).toBeDefined();
    expect(csv === undefined ? [] : csv.trim().split('\n')).toHaveLength(21);
    expect(result.fetched).toEqual([]);
  });

  it('prints JSON or CSV instead of markdown when asked', async () => {
    const json = await run(['check', launchPostID, '--yes', '--json']);
    const answer = JSON.parse(json.stdout);
    expect(answer.buyers).toHaveLength(20);
    expect(answer.breakdown.couldBuy).toBe(20);
    const csv = await run(['check', launchPostID, '--yes', '--csv']);
    expect(csv.stdout.split('\n')[0]).toMatch(/^name,x_handle,x_url,/);
    expect(csv.files.size).toBe(0);
  });

  it('looks up emails on the answer kept from the check, without sorting again', async () => {
    await run(['check', launchPostID, '--yes']);
    const cost = await run(['check', launchPostID, '--emails', '2']);
    expect(cost.stdout).toMatch(/^Using the answer sorted at .*warmest buyers adds about 1 to 4/);
    const looked = await run(['check', launchPostID, '--emails', '2', '--yes']);
    expect(looked.exitCode).toBe(0);
    expect(looked.stderr).toContain('Looking up work emails for 2 people');
    expect(looked.stdout).toContain('Work emails: found 0 of 2 looked up.');
  });

  it('says so for a post with no buyers', async () => {
    const result = await run(['check', zeroPostID, '--yes']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('Nobody who engaged reads as a buyer');
  });

  it('fails with the reason for a post it cannot read', async () => {
    const result = await run(['check', '1234567890', '--yes']);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('Test fixtures have seven posts');
  });

  it('says how to sign in when no Cargo account is found', async () => {
    const result = await run(['check', launchPostID], null);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('npx cargo-ai login');
    expect(result.stderr).toContain('CARGO_API_TOKEN');
  });

  it('refuses bad arguments with exit code 2', async () => {
    const result = await run(['check', 'not a post']);
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toContain('That is not a link to a post on X or LinkedIn.');
  });
});
