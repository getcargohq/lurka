import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { computeStateVersion } from './stateVersion';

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
