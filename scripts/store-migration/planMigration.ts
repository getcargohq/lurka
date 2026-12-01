import { MAX_VALUE_BYTES } from '../../src/server/store/cargoResultStore';
import { encodeMetaKey } from '../../src/server/store/metaKeys';
import { CLAIM_LIFETIME_SECONDS } from '../../src/server/store/resultStoreError';
import type { MigrationStep, RedisEntry } from './planMigration.types';

/**
 * How one Redis key lands in Cargo meta. A claim bucket keeps its count and the time it goes;
 * any other key keeps its value as is. A key meta cannot name, a value that is not JSON, or one
 * over meta's 1 MB is skipped and counted, never guessed at.
 */
export function planMigration(entry: RedisEntry, now: number): MigrationStep {
  if (entry.raw === null) return { kind: 'skip', key: entry.key, reason: 'gone' };
  try {
    encodeMetaKey(entry.key);
  } catch {
    return { kind: 'skip', key: entry.key, reason: 'badKey' };
  }
  if (Buffer.byteLength(entry.raw, 'utf8') > MAX_VALUE_BYTES) {
    return { kind: 'skip', key: entry.key, reason: 'tooBig' };
  }
  const value = parseJson(entry.raw);
  if (value === undefined) return { kind: 'skip', key: entry.key, reason: 'notJSON' };
  if (entry.key.startsWith('claims:') === true) {
    const used = Number(value);
    const lifetime =
      entry.ttlMilliseconds > 0 ? entry.ttlMilliseconds : CLAIM_LIFETIME_SECONDS * 1000;
    return {
      kind: 'claim',
      key: entry.key,
      used: Number.isFinite(used) === true ? used : 0,
      expiresAt: now + lifetime
    };
  }
  return { kind: 'value', key: entry.key, value };
}

/** The part of a key before its first colon, which the copy counts by. */
export function getKeyGroup(key: string): string {
  return key.includes(':') === true ? key.slice(0, key.indexOf(':')) : key;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
