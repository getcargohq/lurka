import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCargoResultStore } from './cargoResultStore';
import { createFakeMeta } from './fakeMeta';
import { claimLifetimeSeconds } from './redisResultStore';

const day = 24 * 60 * 60 * 1000;

function setUp(now = 1_000) {
  const meta = createFakeMeta({ now });
  const writeIDs = { next: 0 };
  const store = createCargoResultStore(meta.adapter, {
    sleep: async () => undefined,
    now: () => meta.clock.now,
    getWriteID: () => {
      writeIDs.next += 1;
      return `w${writeIDs.next}`;
    }
  });
  return { meta, store };
}

const lane = { queue: 'public-queue', running: 'public-running', budget: 'public:2026-12-03' };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the Cargo result store', () => {
  it('writes, reads back and removes JSON values, a null write removing the key', async () => {
    const { meta, store } = setUp();
    await store.write('public:1', { status: 'done', result: { couldBuy: 3, note: null } });

    expect(await store.get('public:1')).toEqual({
      status: 'done',
      result: { couldBuy: 3, note: null }
    });
    expect([...meta.rows.keys()]).toEqual(['public.1']);

    await store.write('public:1', null);
    expect(await store.get('public:1')).toBeNull();
    await store.write('public:2', 'x');
    await store.remove('public:2');
    expect(meta.rows.size).toBe(0);
  });

  it('reads many keys in order, a hundred per bulk read, with null for missing ones', async () => {
    const { meta, store } = setUp();
    const keys = Array.from({ length: 250 }, (_, index) => `public:${index}`);
    await Promise.all(keys.slice(0, 200).map((key, index) => store.write(key, index)));
    meta.calls.getBulk = 0;

    const values = await store.getMany<number>(keys);

    expect(meta.calls.getBulk).toBe(3);
    expect(values.slice(198, 202)).toEqual([198, 199, null, null]);
  });

  it('keeps a value too big for one key in parts, and leaves no old part behind', async () => {
    const { meta, store } = setUp();
    const people = Array.from({ length: 900 }, (_, index) => ({
      handle: `person_${index}`,
      bio: 'Head of revenue at a company that sells to other companies. '.repeat(2)
    }));
    await store.write('public-people:9', { people });

    expect(await store.get('public-people:9')).toEqual({ people });
    expect(meta.rows.get('public-people.9')).toEqual(
      expect.objectContaining({
        value: expect.objectContaining({ lurkaChunks: true, writeID: 'w1' })
      })
    );
    for (const row of meta.rows.values()) {
      expect(JSON.stringify(row.value).length).toBeLessThan(64_000);
    }

    await store.write('public-people:9', { people: people.slice(0, 600) });
    expect([...meta.rows.keys()].filter((key) => key.includes('.w1.'))).toEqual([]);
    expect(await store.getMany(['public-people:9'])).toEqual([{ people: people.slice(0, 600) }]);

    await store.remove('public-people:9');
    expect(meta.rows.size).toBe(0);
  });

  it('lets a daily cap be claimed only that many times, even all at once', async () => {
    const { store } = setUp();
    const claims = await Promise.all(
      [1, 2, 3, 4, 5].map(() => store.claim('public:2026-11-27', 3))
    );

    expect(claims.filter((claimed) => claimed === true)).toHaveLength(3);
    expect(await store.count('public:2026-11-27')).toBe(3);
    expect(await store.claim('public:2026-11-28', 3)).toBe(true);
    expect(await store.count('never-claimed')).toBe(0);
  });

  it('gives a claim bucket its lifetime once, so later claims do not renew it', async () => {
    const { meta, store } = setUp();
    await store.claim('loop:check:2026-11-27', 99);
    meta.clock.now += 3 * day;
    await store.claim('loop:check:2026-11-27', 99);

    expect(await store.count('loop:check:2026-11-27')).toBe(2);
    meta.clock.now = 1_000 + claimLifetimeSeconds * 1000;
    expect(await store.count('loop:check:2026-11-27')).toBe(0);
    expect(meta.rows.has('claims.loop.check.2026-11-27')).toBe(false);
  });

  it('keeps a list newest first, each id once, capped, even when updated all at once', async () => {
    const { store } = setUp();
    await Promise.all(['1', '2', '3', '4'].map((id) => store.prepend('public-index', id, 3)));
    await store.prepend('public-index', '3', 3);

    const list = await store.get<string[]>('public-index');
    expect(list).toHaveLength(3);
    expect(list === null ? [] : list[0]).toBe('3');
  });

  it('loses no id when many are prepended at once below the cap', async () => {
    const { store } = setUp();
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    await Promise.all(ids.map((id) => store.prepend('public-index', id, 400)));

    expect([...((await store.get<string[]>('public-index')) as string[])].sort()).toEqual(ids);
  });

  it('replaces a value that is not a list when prepending, as the file store does', async () => {
    const { store } = setUp();
    await store.write('public-index', { broken: true });
    await store.prepend('public-index', '1', 3);

    expect(await store.get('public-index')).toEqual(['1']);
  });

  it('puts each id in line once and says its place, even when many join at once', async () => {
    const { store } = setUp();
    const places = await Promise.all(['a', 'b', 'c'].map((id) => store.enqueue('queue', id)));

    expect([...places].sort()).toEqual([1, 2, 3]);
    expect(await store.enqueue('queue', 'b')).toBe(
      ((await store.get<string[]>('queue')) as string[]).indexOf('b') + 1
    );
  });

  it('starts the head of the line only while a slot and the budget allow', async () => {
    const { store } = setUp();
    const limits = { concurrency: 2, budgetCap: 3, staleBefore: 0, now: 1000 };
    for (const id of ['a', 'b', 'c', 'd']) await store.enqueue(lane.queue, id);
    const started = await Promise.all([1, 2, 3].map(() => store.startNext(lane, limits)));

    expect([...started].sort()).toEqual(['a', 'b', null]);
    expect(await store.get(lane.running)).toEqual({ a: 1000, b: 1000 });
    expect(await store.get(lane.queue)).toEqual(['c', 'd']);

    await store.release(lane.running, 'a');
    expect(await store.startNext(lane, limits)).toBe('c');
    await store.release(lane.running, 'b');
    expect(await store.startNext(lane, limits)).toBeNull();
    expect(await store.count(lane.budget)).toBe(3);
  });

  it('frees the slot of a read that started before the stale line', async () => {
    const { store } = setUp();
    await store.enqueue(lane.queue, 'a');
    await store.enqueue(lane.queue, 'b');
    await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 0, now: 1000 });

    expect(
      await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 500, now: 2000 })
    ).toBeNull();
    expect(
      await store.startNext(lane, { concurrency: 1, budgetCap: 9, staleBefore: 1500, now: 3000 })
    ).toBe('b');
    expect(await store.get(lane.running)).toEqual({ b: 3000 });
  });

  it('skips a queued id that is already running and drops it from the line', async () => {
    const { store } = setUp();
    await store.write(lane.running, { a: 1000 });
    await store.write(lane.queue, ['a', 'b']);

    expect(
      await store.startNext(lane, { concurrency: 5, budgetCap: 9, staleBefore: 0, now: 2000 })
    ).toBe('b');
    expect(await store.get(lane.queue)).toEqual([]);
  });

  it('never starts one id twice nor more than the slots when many start at once', async () => {
    const { store } = setUp();
    for (const id of ['a', 'b', 'c', 'd', 'e']) await store.enqueue(lane.queue, id);
    const limits = { concurrency: 3, budgetCap: 99, staleBefore: 0, now: 1000 };

    const started = await Promise.all(
      Array.from({ length: 6 }, () => store.startNext(lane, limits))
    );
    const ids = started.filter((id) => id !== null);

    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(Object.keys((await store.get(lane.running)) as object).sort()).toEqual([...ids].sort());
    expect(await store.count(lane.budget)).toBe(3);
  });

  it('tries again when another instance writes the running map first', async () => {
    const { meta, store } = setUp();
    await store.enqueue(lane.queue, 'a');
    await store.enqueue(lane.queue, 'b');
    const once = { done: false };
    meta.interfere = (key) => {
      if (key !== 'public-running' || once.done === true) return;
      once.done = true;
      meta.rows.set(key, { value: { a: 900 }, version: 1, expiresAt: null });
    };

    const started = await store.startNext(lane, {
      concurrency: 2,
      budgetCap: 9,
      staleBefore: 0,
      now: 1000
    });

    expect(meta.calls.conflicts).toBe(1);
    expect(started).toBe('b');
    expect(await store.get(lane.running)).toEqual({ a: 900, b: 1000 });
    expect(await store.get(lane.queue)).toEqual([]);
  });

  it('gives the slot back when the budget filled while it started', async () => {
    const { meta, store } = setUp();
    await store.enqueue(lane.queue, 'a');
    meta.interfere = (key) => {
      if (key !== 'claims.public.2026-12-03') return;
      meta.interfere = null;
      meta.rows.set(key, {
        value: { used: 1, expiresAt: meta.clock.now + day },
        version: 1,
        expiresAt: null
      });
    };

    const started = await store.startNext(lane, {
      concurrency: 2,
      budgetCap: 1,
      staleBefore: 0,
      now: 1000
    });

    expect(started).toBeNull();
    expect(await store.get(lane.running)).toEqual({});
    expect(await store.get(lane.queue)).toEqual(['a']);
  });

  it('gives up with a clear error on a key that every attempt loses', async () => {
    const { meta, store } = setUp();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    meta.interfere = (key) => {
      const row = meta.rows.get(key);
      meta.rows.set(key, {
        value: row !== undefined ? row.value : [],
        version: row !== undefined ? row.version + 1 : 1,
        expiresAt: null
      });
    };

    await expect(store.enqueue('queue', 'a')).rejects.toThrow(
      'Cargo meta enqueue queue lost 8 conflicting writes in a row.'
    );
  });
});
