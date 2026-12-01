import { describe, expect, it } from 'vitest';
import { CLAIM_LIFETIME_SECONDS } from '../../src/server/store/resultStoreError';
import { getKeyGroup, planMigration } from './planMigration';

describe('copying Redis keys to Cargo meta', () => {
  it('keeps a result as it is', () => {
    expect(
      planMigration({ key: 'public:1', raw: '{"status":"done"}', ttlMilliseconds: -1 }, 0)
    ).toEqual({ kind: 'value', key: 'public:1', value: { status: 'done' } });
  });

  it('keeps a claim bucket count and when it goes', () => {
    expect(
      planMigration({ key: 'claims:public:2026-12-03', raw: '7', ttlMilliseconds: 5000 }, 1000)
    ).toEqual({ kind: 'claim', key: 'claims:public:2026-12-03', used: 7, expiresAt: 6000 });
    expect(planMigration({ key: 'claims:x', raw: '1', ttlMilliseconds: -1 }, 0)).toEqual(
      expect.objectContaining({ expiresAt: CLAIM_LIFETIME_SECONDS * 1000 })
    );
  });

  it('skips a key that went, holds no JSON, or that meta cannot name', () => {
    expect(planMigration({ key: 'public:1', raw: null, ttlMilliseconds: -2 }, 0).kind).toBe('skip');
    expect(planMigration({ key: 'public:2', raw: '{', ttlMilliseconds: -1 }, 0)).toEqual({
      kind: 'skip',
      key: 'public:2',
      reason: 'notJSON'
    });
    expect(planMigration({ key: 'odd key', raw: '1', ttlMilliseconds: -1 }, 0)).toEqual({
      kind: 'skip',
      key: 'odd key',
      reason: 'badKey'
    });
  });

  it('skips a value over the 1 MB Cargo meta keeps', () => {
    const raw = JSON.stringify({ bio: 'x'.repeat(1024 * 1024) });
    expect(planMigration({ key: 'public-people:1', raw, ttlMilliseconds: -1 }, 0)).toEqual({
      kind: 'skip',
      key: 'public-people:1',
      reason: 'tooBig'
    });
  });

  it('counts keys by what comes before their first colon', () => {
    expect(getKeyGroup('public-people:1')).toBe('public-people');
    expect(getKeyGroup('public-index')).toBe('public-index');
  });
});
