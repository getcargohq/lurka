import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFileResultStore } from './fileResultStore';

vi.mock('server-only', () => ({}));

let folder = '';

afterEach(async () => {
  if (folder !== '') await rm(folder, { recursive: true, force: true });
});

describe('the result store', () => {
  it('keeps values across store instances through the cache folder', async () => {
    folder = await mkdtemp(join(tmpdir(), 'realreach-store-'));
    await createFileResultStore(folder).write('public:1', { status: 'running', startedAt: 'x' });
    await createFileResultStore(folder).write('public:1', { status: 'done', result: 1 });

    expect(await createFileResultStore(folder).read('public:1')).toEqual({
      status: 'done',
      result: 1
    });
    expect(await createFileResultStore(folder).read('public:2')).toBeNull();
  });

  it('lets a daily cap be claimed only that many times, even all at once', async () => {
    folder = await mkdtemp(join(tmpdir(), 'realreach-store-'));
    const store = createFileResultStore(folder);
    const claims = await Promise.all([1, 2, 3, 4].map(() => store.claim('public:2026-11-27', 3)));

    expect(claims.filter((claimed) => claimed === true)).toHaveLength(3);
    expect(await store.claim('public:2026-11-28', 3)).toBe(true);
  });
});
