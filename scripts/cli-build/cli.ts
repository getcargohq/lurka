import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { cliVersion } from '../../src/cli/version';

/**
 * Bundles `lurka` into one file, packages/cli/dist/lurka.js, so the published package needs
 * nothing from the Next.js app: the pipeline, the Cargo client and the account lookup are in it.
 */

const root = join(import.meta.dirname, '../..');
const outputFile = join(root, 'packages/cli/dist/lurka.js');

function getPackage(folder: string) {
  return JSON.parse(readFileSync(join(root, folder, 'package.json'), 'utf8'));
}

const command = getPackage('packages/cli');
const alias = getPackage('packages/lurka');
const versions = [command.version, alias.version, alias.dependencies['@cargo-ai/lurka']];
if (versions.some((version) => version !== cliVersion) === true) {
  throw new Error(
    `Versions differ: src/cli/version.ts says ${cliVersion}, packages/cli ${versions[0]}, packages/lurka ${versions[1]} depending on ${versions[2]}.`
  );
}

await build({
  entryPoints: [join(root, 'src/cli/main.ts')],
  outfile: outputFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  minify: true,
  legalComments: 'none',
  // `server-only` refuses to load outside React's server build; on the command line every module
  // is server code, so it is the empty module Next.js itself uses there.
  alias: { 'server-only': join(root, 'node_modules/server-only/empty.js') },
  // Some bundled packages are CommonJS and call require for Node's own modules.
  banner: {
    js: "#!/usr/bin/env node\nimport { createRequire as lurkaCreateRequire } from 'node:module';\nconst require = lurkaCreateRequire(import.meta.url);"
  },
  logLevel: 'warning'
});

chmodSync(outputFile, 0o755);
process.stdout.write(`Built ${outputFile.slice(root.length + 1)} (${cliVersion}).\n`);
