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

  it('puts each id in line once and says its place, even when many join at once', async () => {
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    const store = createFileResultStore(folder);
    const places = await Promise.all(['a', 'b', 'c'].map((id) => store.enqueue('queue', id)));

    expect(places).toEqual([1, 2, 3]);
    expect(await store.enqueue('queue', 'b')).toBe(2);
    expect(await createFileResultStore(folder).read('queue')).toEqual(['a', 'b', 'c']);
  });

  it('starts the head of the line only while a slot and the budget allow', async () => {
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    const store = createFileResultStore(folder);
    const lane = { queue: 'queue', running: 'running', budget: 'public:2026-12-03' };
    const limits = { concurrency: 2, budgetCap: 3, staleBefore: 0, now: 1000 };
    await Promise.all(['a', 'b', 'c', 'd'].map((id) => store.enqueue('queue', id)));
    const started = await Promise.all([1, 2, 3].map(() => store.startNext(lane, limits)));

    expect(started).toEqual(['a', 'b', null]);
    expect(await store.read('running')).toEqual({ a: 1000, b: 1000 });
    expect(await store.read('queue')).toEqual(['c', 'd']);

    await store.release('running', 'a');
    expect(await store.startNext(lane, limits)).toBe('c');
    await store.release('running', 'b');
    expect(await store.startNext(lane, limits)).toBeNull();
    expect(await store.count('public:2026-12-03')).toBe(3);
  });

  it('frees the slot of a read that started before the stale line', async () => {
    folder = await mkdtemp(join(tmpdir(), 'lurka-store-'));
    const store = createFileResultStore(folder);
    const lane = { queue: 'queue', running: 'running', budget: 'public:2026-12-03' };
    await store.enqueue('queue', 'a');
    await store.enqueue('queue', 'b');
    await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 0, now: 1000 });

    expect(
      await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 500, now: 2000 })
    ).toBeNull();
    expect(
      await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 1500, now: 3000 })
    ).toBe('b');
    expect(await store.read('running')).toEqual({ b: 3000 });
  });
});
