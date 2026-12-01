import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { MetaAdapter } from './cargoMetaStore.types';
import { ResultStoreError } from './resultStoreError';

/** Keys per bulk read of Cargo's workspace meta. */
export const META_BULK_LIMIT = 100;

/**
 * Cargo's workspace meta through the API client, as the hosted workspace's own keys. A missing
 * or expired key reads as null; a write over a version that moved answers `versionMismatch`;
 * `ifVersion: 0` writes only where the key is missing or expired, and a write without
 * `expiresInSeconds` clears the expiry. Any other failure throws and is logged, so the store
 * never reads an unreachable Cargo as an empty key.
 */
export function createApiMetaAdapter(api: Api): MetaAdapter {
  const { meta } = api.workspaceManagement;
  return {
    get: async (key) => {
      const entry = await attempt(`GET ${key}`, () => meta.get(key));
      return entry !== undefined ? { value: entry.value, version: entry.version } : null;
    },
    getBulk: async (keys) => {
      if (keys.length === 0) return new Map();
      if (keys.length > META_BULK_LIMIT) {
        throw getLoggedError(`Cargo meta reads at most ${META_BULK_LIMIT} keys at once.`);
      }
      const { entries } = await attempt(`bulk read from ${keys[0]}`, () => meta.getBulk({ keys }));
      return new Map(
        entries.map((entry) => [entry.key, { value: entry.value, version: entry.version }])
      );
    },
    set: async (key, value, options) => {
      const result = await attempt(`PUT ${key}`, () =>
        meta.set({
          key,
          value,
          ifVersion: options.ifVersion,
          expiresInSeconds: options.expiresInSeconds
        })
      );
      return result.outcome === 'set'
        ? { outcome: 'written', version: result.version }
        : { outcome: 'versionMismatch' };
    },
    remove: async (key) => {
      await attempt(`DELETE ${key}`, () => meta.remove(key));
    }
  };
}

async function attempt<Result>(label: string, call: () => Promise<Result>): Promise<Result> {
  try {
    return await call();
  } catch (error) {
    throw getLoggedError(
      `Cargo meta ${label} failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function getLoggedError(message: string): ResultStoreError {
  console.error(message);
  return new ResultStoreError(message);
}
