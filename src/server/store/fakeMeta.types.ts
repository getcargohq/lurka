import type { MetaAdapter } from './cargoMetaStore.types';

export type FakeMetaRow = { value: unknown; version: number; expiresAt: number | null };

export type FakeMetaOptions = { now?: number };

export type FakeMeta = {
  adapter: MetaAdapter;
  rows: Map<string, FakeMetaRow>;
  calls: { getBulk: number; set: number; conflicts: number };
  /** Epoch milliseconds; a test moves it to expire keys. */
  clock: { now: number };
  /** Runs before every write is checked, so a test can land another instance's write first. */
  interfere: ((key: string) => void) | null;
};
