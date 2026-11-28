import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { computeStateVersion, listStateFiles } from './stateVersion';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const folders: string[] = [];

function buildRoot(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'project-version-'));
  folders.push(root);
  const withPackage = {
    'node_modules/@cargo-ai/cdk/package.json': '{"version":"1.0.0"}',
    ...files
  };
  for (const [file, content] of Object.entries(withPackage)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }
  return root;
}

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('the files a deploy reads', () => {
  it('follows the project into the app files it imports, and no further', () => {
    const root = buildRoot({
      'cargo/infra/models.ts': "import { query } from '../../src/lib/query';",
      'cargo/infra/models.test.ts': "import { other } from '../../src/lib/other';",
      'src/lib/query.ts': "import type { Row } from '../types';\nexport const query = '';",
      'src/types/index.ts': 'export type Row = {};',
      'src/lib/other.ts': 'export const other = 1;',
      'src/lib/unused.ts': 'export const unused = 1;'
    });

    return expect(listStateFiles(root)).resolves.toEqual([
      'cargo/infra/models.ts',
      'src/lib/query.ts',
      'src/types/index.ts'
    ]);
  });

  it('includes what the real project imports from the app', async () => {
    const files = await listStateFiles(appRoot);

    expect(files).toContain('cargo/infra/models.ts');
    expect(files).toContain('cargo/deploy/deployFromApp.ts');
    expect(files).toContain('src/server/data/live/queries/feedQueries.ts');
  });
});

describe('the project version', () => {
  it('changes when an imported app file changes, not when another one does', async () => {
    const files = {
      'cargo/infra/models.ts': "import { query } from '../../src/lib/query';",
      'src/lib/query.ts': "export const query = 'a';",
      'src/lib/unused.ts': 'export const unused = 1;'
    };
    const before = await computeStateVersion(buildRoot(files));

    expect(
      await computeStateVersion(
        buildRoot({ ...files, 'src/lib/unused.ts': 'export const unused = 2;' })
      )
    ).toBe(before);
    expect(
      await computeStateVersion(
        buildRoot({ ...files, 'src/lib/query.ts': "export const query = 'b';" })
      )
    ).not.toBe(before);
  });
});
