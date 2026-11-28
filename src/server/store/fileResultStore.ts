import 'server-only';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ResultStore } from './resultStore.types';

function chooseCacheFolder(): string {
  const folder = process.env.REALREACH_CACHE_DIR;
  return folder !== undefined && folder !== '' ? folder : join(process.cwd(), '.cache');
}

function nameFile(folder: string, key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const hash = createHash('sha256').update(key).digest('hex').slice(0, 12);
  return join(folder, `${safe}-${hash}.json`);
}

/**
 * Memory first, then a JSON file per key. A file that cannot be written (a read-only
 * deployment) leaves the value in memory only, which is enough for one instance.
 */
export function createFileResultStore(folder: string = chooseCacheFolder()): ResultStore {
  const memory = new Map<string, unknown>();

  const readValue = async (key: string): Promise<unknown> => {
    if (memory.has(key) === true) return memory.get(key);
    try {
      const value = JSON.parse(await readFile(nameFile(folder, key), 'utf8')) as unknown;
      memory.set(key, value);
      return value;
    } catch {
      return null;
    }
  };

  // Files are written one after another, so the last value set is the last one on disk.
  let fileWrites = Promise.resolve();

  const writeValue = (key: string, value: unknown): Promise<void> => {
    memory.set(key, value);
    const serialized = JSON.stringify(value);
    fileWrites = fileWrites.then(async () => {
      try {
        await mkdir(folder, { recursive: true });
        await writeFile(nameFile(folder, key), serialized);
      } catch (error) {
        console.error(`Kept ${key} in memory only: ${String(error)}`);
      }
    });
    return fileWrites;
  };

  let claims = Promise.resolve(true);

  return {
    read: async <Value>(key: string) => (await readValue(key)) as Value | null,
    write: (key, value) => writeValue(key, value),
    claim: (bucket, cap) => {
      // One claim at a time, so two requests never both take the last slot.
      claims = claims.then(async () => {
        const stored = await readValue(`claims:${bucket}`);
        const used = typeof stored === 'number' ? stored : 0;
        if (used >= cap) return false;
        await writeValue(`claims:${bucket}`, used + 1);
        return true;
      });
      return claims;
    }
  };
}

let sharedStore: ResultStore | undefined;

export function getResultStore(): ResultStore {
  if (sharedStore === undefined) sharedStore = createFileResultStore();
  return sharedStore;
}
