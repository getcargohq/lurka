import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Api } from '@cargo-ai/api';
import type { AppMetaStore } from '../../../types';
import { getLocalSignInToken } from '../../cargo/localSignIn';
import { getCacheFolder } from '../../store/fileResultStore';

const LOCAL_WRITES: { queue: Promise<void> } = { queue: Promise.resolve() };

export function getAppMetaStore(api: Api): AppMetaStore {
  if (getLocalSignInToken() === undefined) {
    return {
      get: async (key) => {
        const entry = await api.workspaceManagement.meta.get(key);
        return entry !== undefined ? entry.value : undefined;
      },
      set: async (key, value) => {
        await api.workspaceManagement.meta.set({ key, value });
      }
    };
  }
  return {
    get: async (key) => {
      await LOCAL_WRITES.queue;
      return (await getLocalMeta())[key];
    },
    set: (key, value) => {
      // One write at a time, each a whole new file swapped in, so two writes never drop each
      // other's keys and a read never sees half a file.
      const write = LOCAL_WRITES.queue.then(async () => {
        const meta = await getLocalMeta();
        await mkdir(getCacheFolder(), { recursive: true });
        const temporary = `${getLocalFile()}.${process.pid}.tmp`;
        await writeFile(temporary, JSON.stringify({ ...meta, [key]: value }));
        await rename(temporary, getLocalFile());
      });
      // A failed write is the caller's to see; the next one still runs.
      LOCAL_WRITES.queue = write.catch(() => undefined);
      return write;
    }
  };
}

function getLocalFile(): string {
  return join(getCacheFolder(), 'local-meta.json');
}

async function getLocalMeta(): Promise<Record<string, unknown>> {
  try {
    return JSON.parse(await readFile(getLocalFile(), 'utf8'));
  } catch {
    return {};
  }
}
