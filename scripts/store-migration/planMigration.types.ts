/** One Redis key as the copy found it: its JSON text and its remaining lifetime (-1 for none). */
export type RedisEntry = { key: string; raw: string | null; ttlMilliseconds: number };

/** What the copy does with one key. */
export type MigrationStep =
  | { kind: 'value'; key: string; value: unknown }
  | { kind: 'claim'; key: string; used: number; expiresAt: number }
  | { kind: 'skip'; key: string; reason: 'gone' | 'notJSON' | 'badKey' | 'tooBig' };
