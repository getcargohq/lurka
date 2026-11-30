import { metaBulkLimit } from './cargoMetaAdapter';
import type { FakeMeta, FakeMetaOptions, FakeMetaRow } from './fakeMeta.types';

/**
 * Cargo's workspace meta in memory, for tests: versions that every write bumps, `ifVersion`
 * writes that answer a mismatch, expiry on a clock the test moves, and an `interfere` hook that
 * lands another instance's write just before a write, so a test can force a conflict.
 */
export function createFakeMeta(options: FakeMetaOptions = {}): FakeMeta {
  const rows = new Map<string, FakeMetaRow>();
  const clock = { now: options.now !== undefined ? options.now : 0 };
  const calls = { getBulk: 0, set: 0, conflicts: 0 };

  const getLive = (key: string): FakeMetaRow | null => {
    const row = rows.get(key);
    if (row === undefined) return null;
    if (row.expiresAt !== null && row.expiresAt <= clock.now) {
      rows.delete(key);
      return null;
    }
    return row;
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
        if (keys.length > metaBulkLimit) throw new Error('too many keys');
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
        const row = getLive(key);
        const version = row !== null ? row.version : 0;
        if (writeOptions.ifVersion !== undefined && writeOptions.ifVersion !== version) {
          calls.conflicts += 1;
          return { outcome: 'versionMismatch' };
        }
        if (value === null) throw new Error('Cargo meta refuses null');
        rows.set(key, {
          value: structuredClone(value),
          version: version + 1,
          expiresAt:
            writeOptions.expiresInSeconds !== undefined
              ? clock.now + writeOptions.expiresInSeconds * 1000
              : null
        });
        return { outcome: 'written', version: version + 1 };
      },
      remove: async (key) => {
        await tick();
        rows.delete(key);
      }
    }
  };
  return fake;
}
