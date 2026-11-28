import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const filesBundledIntoCargo = [
  'queries/columns.ts',
  'queries/feedQueries.ts',
  'queries/rows.ts',
  'mappers.ts',
  'today.ts',
  'delivery/deliveryRecords.ts'
];

const forbiddenImports = [
  /from '(\.\.?\/)+client/,
  /from '(\.\.?\/)+session'/,
  /from '@\/server\/data\/(live\/)?(client|session)'/,
  /'@cargo-ai\/api'/,
  /server-only/
];

function readImports(fileName: string): string[] {
  const source = readFileSync(new URL(`./${fileName}`, import.meta.url), 'utf8');
  return source.split('\n').filter((line) => /^import |^} from /.test(line));
}

describe('code that Cargo bundles into its scripts', () => {
  it.each(filesBundledIntoCargo)('%s reaches no client, session, API or credentials', (file) => {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    const imports = readImports(file);

    for (const pattern of forbiddenImports) {
      expect(imports.filter((line) => pattern.test(line))).toEqual([]);
    }
    expect(source).not.toContain('process.env');
  });
});
