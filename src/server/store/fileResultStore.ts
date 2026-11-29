import 'server-only';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { addToQueue, parseQueue, parseRunning, removeRunning, takeNext } from './queueLane';
import type { ResultStore } from './resultStore.types';

export function getCacheFolder(): string {
  const folder = process.env.LURKA_CACHE_DIR;
  return folder !== undefined && folder !== '' ? folder : join(process.cwd(), '.cache');
}

function getFileName(folder: string, key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const hash = createHash('sha256').update(key).digest('hex').slice(0, 12);
  return join(folder, `${safe}-${hash}.json`);
}

/**
 * Memory first, then a JSON file per key. A file that cannot be written (a read-only
 * deployment) leaves the value in memory only, which is enough for one instance.
 */
export function createFileResultStore(folder: string = getCacheFolder()): ResultStore {
  const memory = new Map<string, unknown>();

  const getValue = async (key: string): Promise<unknown> => {
    if (memory.has(key) === true) return memory.get(key);
    try {
      const value = JSON.parse(await readFile(getFileName(folder, key), 'utf8')) as unknown;
      memory.set(key, value);
      return value;
    } catch {
      return null;
    }
  };

  // Files are written one after another, so the last value set is the last one on disk.
  const queues = {
    fileWrites: Promise.resolve(),
    claims: Promise.resolve(true),
    lists: Promise.resolve(),
    queues: Promise.resolve<unknown>(null)
  };

  // One queue change at a time, so two requests never take the same slot or place.
  const changeQueue = <Result>(change: () => Promise<Result>): Promise<Result> => {
    const next = queues.queues.then(change);
    queues.queues = next.catch(() => null);
    return next;
  };

  const writeValue = (key: string, value: unknown): Promise<void> => {
    memory.set(key, value);
    const serialized = JSON.stringify(value);
    queues.fileWrites = queues.fileWrites.then(async () => {
      try {
        await mkdir(folder, { recursive: true });
        await writeFile(getFileName(folder, key), serialized);
      } catch (error) {
        console.error(`Kept ${key} in memory only: ${String(error)}`);
      }
    });
    return queues.fileWrites;
  };

  const countUses = async (bucket: string): Promise<number> =>
    z
      .number()
      .catch(0)
      .parse(await getValue(`claims:${bucket}`));

  return {
    read: async <Value>(key: string) => (await getValue(key)) as Value | null,
    readMany: async <Value>(keys: string[]) =>
      (await Promise.all(keys.map((key) => getValue(key)))) as (Value | null)[],
    write: (key, value) => writeValue(key, value),
    remove: (key) => {
      memory.delete(key);
      queues.fileWrites = queues.fileWrites.then(async () => {
        try {
          await rm(getFileName(folder, key), { force: true });
        } catch (error) {
          console.error(`Could not remove ${key} from disk: ${String(error)}`);
        }
      });
      return queues.fileWrites;
    },
    claim: (bucket, cap) => {
      // One claim at a time, so two requests never both take the last slot.
      queues.claims = queues.claims.then(async () => {
        const used = await countUses(bucket);
        if (used >= cap) return false;
        await writeValue(`claims:${bucket}`, used + 1);
        return true;
      });
      return queues.claims;
    },
    count: countUses,
    prepend: (key, id, cap) => {
      // One list update at a time, so two reads finishing together both land.
      queues.lists = queues.lists.then(async () => {
        const list = z
          .array(z.string())
          .catch([])
          .parse(await getValue(key));
        await writeValue(key, [id, ...list.filter((entry) => entry !== id)].slice(0, cap));
      });
      return queues.lists;
    },
    enqueue: (key, id) =>
      changeQueue(async () => {
        const added = addToQueue(parseQueue(await getValue(key)), id);
        await writeValue(key, added.queue);
        return added.place;
      }),
    startNext: (lane, limits) =>
      changeQueue(async () => {
        const next = takeNext(
          {
            queue: parseQueue(await getValue(lane.queue)),
            running: parseRunning(await getValue(lane.running)),
            used: await countUses(lane.budget)
          },
          limits
        );
        await writeValue(lane.queue, next.queue);
        await writeValue(lane.running, next.running);
        if (next.startedID !== null) await writeValue(`claims:${lane.budget}`, next.used);
        return next.startedID;
      }),
    release: (key, id) =>
      changeQueue(async () => {
        await writeValue(key, removeRunning(parseRunning(await getValue(key)), id));
      })
  };
}
