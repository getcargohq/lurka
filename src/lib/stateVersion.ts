import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

/** The folders a deploy loads: resources, run-once executions, and the deploy script itself. */
const stateEntryFolders = ['cargo/infra', 'cargo/outputs', 'cargo/deploy'];

const cdkPackage = 'node_modules/@cargo-ai/cdk/package.json';

async function listTypeScript(folder: string): Promise<string[]> {
  if (existsSync(folder) === false) return [];
  const files: string[] = [];
  for (const entry of await readdir(folder)) {
    if (entry.startsWith('.') === true) continue;
    const path = join(folder, entry);
    if ((await stat(path)).isDirectory() === true) {
      files.push(...(await listTypeScript(path)));
    } else if (entry.endsWith('.ts') === true && entry.endsWith('.test.ts') === false) {
      files.push(path);
    }
  }
  return files;
}

function resolveImport(fromFile: string, specifier: string): string | null {
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')];
  const found = candidates.find((candidate) => existsSync(candidate));
  return found !== undefined ? found : null;
}

/**
 * Every file a deploy reads: the project's own files and the app files they import, followed
 * import by import, so a change anywhere a resource comes from changes the version.
 */
export async function listStateFiles(root: string): Promise<string[]> {
  const pending = (
    await Promise.all(stateEntryFolders.map((folder) => listTypeScript(join(root, folder))))
  ).flat();
  const seen = new Set<string>();
  while (pending.length > 0) {
    const file = pending.pop();
    if (file === undefined || seen.has(file) === true) continue;
    seen.add(file);
    const source = await readFile(file, 'utf8');
    for (const match of source.matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
      const imported = resolveImport(file, match[1]);
      if (imported !== null) pending.push(imported);
    }
  }
  return [...seen].map((file) => relative(root, file)).sort();
}

/**
 * A hash of what a deploy would declare, computed when the app builds and compared with the
 * one stored after the workspace's last deploy.
 */
export async function computeStateVersion(root: string): Promise<string> {
  const hash = createHash('sha256');
  for (const file of [...(await listStateFiles(root)), cdkPackage]) {
    hash.update(file);
    hash.update('\0');
    hash.update(await readFile(join(root, file)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}
