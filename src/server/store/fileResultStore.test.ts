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
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    await createFileResultStore(folder).write('public:1', { status: 'running', startedAt: 'x' });
    await createFileResultStore(folder).write('public:1', { status: 'done', result: 1 });

    expect(await createFileResultStore(folder).read('public:1')).toEqual({
      status: 'done',
      result: 1
    });
    expect(await createFileResultStore(folder).read('public:2')).toBeNull();
  });

  it('lets a daily cap be claimed only that many times, even all at once', async () => {
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    const store = createFileResultStore(folder);
    const claims = await Promise.all([1, 2, 3, 4].map(() => store.claim('public:2026-11-27', 3)));

    expect(claims.filter((claimed) => claimed === true)).toHaveLength(3);
    expect(await store.claim('public:2026-11-28', 3)).toBe(true);
  });

  it('keeps a list newest first, each id once, capped, even when updated all at once', async () => {
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    const store = createFileResultStore(folder);
    await Promise.all(['1', '2', '3', '4'].map((id) => store.prepend('public-index', id, 3)));
    await store.prepend('public-index', '3', 3);

    expect(await store.read('public-index')).toEqual(['3', '4', '2']);
    expect(await createFileResultStore(folder).read('public-index')).toEqual(['3', '4', '2']);
  });
});
