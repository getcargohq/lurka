import { META_BULK_LIMIT } from './cargoMetaAdapter';
import type { FakeMeta, FakeMetaOptions, FakeMetaRow } from './fakeMeta.types';

/**
 * Cargo's workspace meta in memory, for tests: versions that every write bumps, `ifVersion`
 * writes that answer a mismatch (0 matching a missing or expired key), expiry on a clock the
 * test moves, a write without an expiry clearing it, and an `interfere` hook that
 * lands another instance's write just before a write, so a test can force a conflict.
 */
export function createFakeMeta(options: FakeMetaOptions = {}): FakeMeta {
  const rows = new Map<string, FakeMetaRow>();
  const clock = { now: options.now !== undefined ? options.now : 0 };
  const calls = { getBulk: 0, set: 0, conflicts: 0 };

  const getLive = (key: string): FakeMetaRow | null => {
    const row = rows.get(key);
    if (row === undefined) return null;
    return row.expiresAt !== null && row.expiresAt <= clock.now ? null : row;
  };

  const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  const fake: FakeMeta = {
    rows,
    calls,
    clock,
    interfere: null,
    adapter: {
      get: async (key) => {
        await tick();
        const row = getLive(key);
        return row !== null ? { value: structuredClone(row.value), version: row.version } : null;
      },
      getBulk: async (keys) => {
        await tick();
        calls.getBulk += 1;
        if (keys.length > META_BULK_LIMIT) throw new Error('too many keys');
        const found = new Map<string, { value: unknown; version: number }>();
        for (const key of keys) {
          const row = getLive(key);
          if (row !== null)
            found.set(key, { value: structuredClone(row.value), version: row.version });
        }
        return found;
      },
      set: async (key, value, writeOptions) => {
        await tick();
        calls.set += 1;
        if (fake.interfere !== null) fake.interfere(key);
        const live = getLive(key);
        const stored = rows.get(key);
        const version = live !== null ? live.version : 0;
        if (writeOptions.ifVersion !== undefined && writeOptions.ifVersion !== version) {
          calls.conflicts += 1;
          return { outcome: 'versionMismatch' };
        }
        if (value === null) throw new Error('Cargo meta refuses null');
        // Cargo keeps counting over an expired row, so its version never goes back.
        const nextVersion = (stored !== undefined ? stored.version : 0) + 1;
        rows.set(key, {
          value: structuredClone(value),
          version: nextVersion,
          expiresAt:
            writeOptions.expiresInSeconds !== undefined
              ? clock.now + writeOptions.expiresInSeconds * 1000
              : null
        });
        return { outcome: 'written', version: nextVersion };
      },
      remove: async (key) => {
        await tick();
        rows.delete(key);
      }
    }
  };
  return fake;
}

/** The store key a meta key holds, so a test can read the fake meta back as the store wrote it. */
export function decodeMetaKey(metaKey: string): string {
  return metaKey.replace(/\./g, ':');
}
