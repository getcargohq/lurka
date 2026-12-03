import { describe, expect, it } from 'vitest';
import { autopostTickBucket, postedBucket } from '../autopost/autopostKeys';
import { PUBLIC_INDEX_KEY, publicKey, publicPeopleKey } from '../data/publicKeys';
import { workspaceKey } from '../data/workspaceRuns';
import { decodeMetaKey } from './fakeMeta';
import { encodeMetaKey, META_KEY_MAX_LENGTH } from './metaKeys';

describe('store keys as Cargo meta keys', () => {
  it('turns every colon into a dot and back', () => {
    const keys = [
      publicKey('2123850834622742627'),
      publicPeopleKey('2123850834622742627'),
      PUBLIC_INDEX_KEY,
      `claims:${autopostTickBucket(new Date(0).toISOString().slice(0, 16))}`,
      `claims:${postedBucket('live', '2123850834622742627')}`,
      workspaceKey('00000000-0000-4000-8000-000000000001', '2123850834622742627')
    ];
    for (const key of keys) {
      const encoded = encodeMetaKey(key);
      expect(encoded).toMatch(/^[A-Za-z0-9._-]+$/);
      expect(encoded.length).toBeLessThanOrEqual(META_KEY_MAX_LENGTH);
      expect(decodeMetaKey(encoded)).toBe(key);
    }
  });

  it('refuses a key holding a dot or any other character meta cannot keep', () => {
    expect(() => encodeMetaKey('public:1.5')).toThrow('a character Cargo meta cannot hold');
    expect(() => encodeMetaKey('public:a b')).toThrow('a character Cargo meta cannot hold');
  });

  it('refuses a key longer than meta allows', () => {
    expect(() => encodeMetaKey(`public:${'9'.repeat(130)}`)).toThrow('longer than 128');
  });
});
