import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkSource, checkStylesheet, readKitColorNames } from './checkUiKit';
import type { Violation } from './checkUiKit.types';

const repositoryRoot = join(import.meta.dirname, '..', '..');
const sourceRoot = join(repositoryRoot, 'src');
const SKIPPED_PATHS = [/^src\/server\//, /\.test\.ts$/];

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

const kitColorNames = readKitColorNames(
  readFileSync(join(repositoryRoot, 'node_modules/@cargo-ai/ui/build/styles.css'), 'utf8'),
  readFileSync(join(sourceRoot, 'app/globals.css'), 'utf8')
);

const violations: Violation[] = listFiles(sourceRoot).flatMap((path) => {
  const fileName = relative(repositoryRoot, path);
  if (SKIPPED_PATHS.some((pattern) => pattern.test(fileName))) return [];
  if (fileName.endsWith('.css')) return checkStylesheet(fileName, readFileSync(path, 'utf8'));
  if (!/\.tsx?$/.test(fileName)) return [];
  return checkSource(fileName, readFileSync(path, 'utf8'), kitColorNames);
});

for (const violation of violations) {
  process.stderr.write(
    `${violation.fileName}:${violation.line} ${violation.rule} ${violation.message}\n`
  );
}
if (violations.length > 0) {
  process.stderr.write(
    `\n${violations.length} styles bypass @cargo-ai/ui. The rules are in scripts/ui-kit/checkUiKit.ts.\n`
  );
  process.exit(1);
}
process.stdout.write('Every style comes from @cargo-ai/ui.\n');
