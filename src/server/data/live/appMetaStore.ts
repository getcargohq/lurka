import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Api } from '@cargo-ai/api';
import { getLocalSignInToken } from '../../cargo/localSignIn';
import { getCacheFolder } from '../../store/fileResultStore';

/**
 * What Lurka keeps per workspace: the state it deploys into and the posts read. Cargo keeps
 * it as the OAuth app's meta, which only an OAuth sign-in may use, so local sign-in keeps it in
 * a file of the cache folder instead: its token reaches one workspace.
 */
export type AppMetaStore = {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: unknown) => Promise<void>;
};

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

const localWrites: { queue: Promise<void> } = { queue: Promise.resolve() };

export function getAppMetaStore(api: Api): AppMetaStore {
  if (getLocalSignInToken() === undefined) {
    return {
      get: (key) => api.oauth.meta.get(key),
      set: (key, value) => api.oauth.meta.set({ key, value })
    };
  }
  return {
    get: async (key) => {
      await localWrites.queue;
      return (await getLocalMeta())[key];
    },
    set: (key, value) => {
      // One write at a time, each a whole new file swapped in, so two writes never drop each
      // other's keys and a read never sees half a file.
      const write = localWrites.queue.then(async () => {
        const meta = await getLocalMeta();
        await mkdir(getCacheFolder(), { recursive: true });
        const temporary = `${getLocalFile()}.${process.pid}.tmp`;
        await writeFile(temporary, JSON.stringify({ ...meta, [key]: value }));
        await rename(temporary, getLocalFile());
      });
      // A failed write is the caller's to see; the next one still runs.
      localWrites.queue = write.catch(() => undefined);
      return write;
    }
  };
}
