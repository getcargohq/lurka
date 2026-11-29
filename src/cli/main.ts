import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isTestFixtures } from '../server/fixturesMode';
import { openCargoApi } from './cargoAccess';
import { createFixtureEngine } from './fixtureEngine';
import { createLiveEngine } from './liveEngine';
import { runCli } from './runCli';

/** The `lurka` binary: the real world wired into runCli. */
async function main(): Promise<void> {
  const keptFolder = process.env.LURKA_KEPT_FOLDER;
  const exitCode = await runCli(process.argv.slice(2), {
    variables: process.env,
    output: {
      writeOut: (text) => process.stdout.write(text),
      writeError: (text) => process.stderr.write(text),
      writeFile: (path, content) => writeFile(path, content)
    },
    openEngine: async () => {
      if (isTestFixtures() === true) return createFixtureEngine();
      const api = openCargoApi();
      return api !== null ? createLiveEngine(api) : null;
    },
    fetchURL: (url) => fetch(url),
    keptFolder:
      keptFolder !== undefined && keptFolder !== '' ? keptFolder : join(tmpdir(), 'lurka'),
    workingFolder: process.cwd()
  });
  // Not process.exit: it can cut off an answer still being written to a pipe.
  process.exitCode = exitCode;
}

void main();
