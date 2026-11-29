import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { cliVersion } from '../../src/cli/version';

/**
 * Bundles `lurka` into one file, packages/cli/dist/lurka.js, so the published package needs
 * nothing from the Next.js app: the pipeline, the Cargo client and the account lookup are in it.
 */

const root = join(import.meta.dirname, '../..');
const packageFolder = join(root, 'packages/cli');
const outputFile = join(packageFolder, 'dist/lurka.js');

const packageVersion = JSON.parse(
  readFileSync(join(packageFolder, 'package.json'), 'utf8')
).version;
if (packageVersion !== cliVersion) {
  throw new Error(
    `packages/cli/package.json says ${packageVersion} but src/cli/version.ts says ${cliVersion}.`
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
