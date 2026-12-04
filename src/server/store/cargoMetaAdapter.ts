import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { MetaAdapter } from './cargoMetaStore.types';
import { ResultStoreError } from './resultStoreError';

/** Keys per bulk read of Cargo's workspace meta. */
export const META_BULK_LIMIT = 100;

/**
 * How long one meta call may take. The API client waits six minutes before it gives up, so a
 * hung Cargo would otherwise hold every page that reads the store until Vercel cuts it off.
 */
export const META_CALL_LIMIT_MILLISECONDS = 8000;

/**
 * Cargo's workspace meta through the API client, as the hosted workspace's own keys. A missing
 * or expired key reads as null; a write over a version that moved answers `versionMismatch`;
 * `ifVersion: 0` writes only where the key is missing or expired, and a write without
 * `expiresInSeconds` clears the expiry. Any other failure, or a call still unanswered after
 * `META_CALL_LIMIT_MILLISECONDS`, throws and is logged, so the store never reads an unreachable
 * Cargo as an empty key. A write that runs out of time may still land, as one cut off by the
 * network can.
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
  const limit = startTimeLimit();
  try {
    return await Promise.race([call(), limit.expired]);
  } catch (error) {
    throw getLoggedError(
      `Cargo meta ${label} failed: ${error instanceof Error ? error.message : String(error)}`
    );
  } finally {
    limit.cancel();
  }
}

/** A promise that rejects once a meta call has had its time, and a way to stop it first. */
function startTimeLimit(): { expired: Promise<never>; cancel: () => void } {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const expired = new Promise<never>((_, reject) => {
    timers.push(
      setTimeout(
        () => reject(new Error(`no answer after ${META_CALL_LIMIT_MILLISECONDS} ms`)),
        META_CALL_LIMIT_MILLISECONDS
      )
    );
  });
  return { expired, cancel: () => timers.forEach(clearTimeout) };
}

function getLoggedError(message: string): ResultStoreError {
  console.error(message);
  return new ResultStoreError(message);
}
