import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkCodeStyle } from './checkCodeStyle';

const projectRoot = join(import.meta.dirname, '..', '..');
const checkedRoots = ['src', 'cargo/infra', 'cargo/outputs'];
const workflowBodies = [
  'cargo/infra/alertWorkflow.ts',
  'cargo/infra/crm.ts',
  'cargo/infra/signalWorkflow.ts'
];

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

const violations = checkedRoots
  .flatMap((root) => listFiles(join(projectRoot, root)))
  .filter((path) => /\.tsx?$/.test(path) && /\.test\.tsx?$/.test(path) === false)
  .filter((path) => workflowBodies.includes(relative(projectRoot, path)) === false)
  .flatMap((path) => checkCodeStyle(relative(projectRoot, path), readFileSync(path, 'utf8')));

for (const violation of violations) {
  process.stderr.write(
    `${violation.fileName}:${violation.line} ${violation.rule} ${violation.message}\n`
  );
}
if (violations.length > 0) {
  process.stderr.write(
    `\n${violations.length} lines break the code style. The rules are in scripts/code-style/checkCodeStyle.ts.\n`
  );
  process.exit(1);
}
process.stdout.write('Code style is clean.\n');
