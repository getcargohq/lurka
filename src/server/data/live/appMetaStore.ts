import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Api } from '@cargo-ai/api';
import { getLocalSignInToken } from '../../cargo/localSignIn';
import { getCacheFolder } from '../../store/fileResultStore';

/**
 * What Realreach keeps per workspace: the state it deploys into and the posts read. Cargo keeps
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

export function getAppMetaStore(api: Api): AppMetaStore {
  if (getLocalSignInToken() === undefined) {
    return {
      get: (key) => api.oauth.meta.get(key),
      set: (key, value) => api.oauth.meta.set({ key, value })
    };
  }
  return {
    get: async (key) => (await getLocalMeta())[key],
    set: async (key, value) => {
      const meta = await getLocalMeta();
      await mkdir(getCacheFolder(), { recursive: true });
      await writeFile(getLocalFile(), JSON.stringify({ ...meta, [key]: value }));
    }
  };
}
