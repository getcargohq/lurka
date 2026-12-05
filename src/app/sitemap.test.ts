import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { GUIDES } from '@/lib/guides';
import { buildPostSummary } from '@/lib/testFixtures';
import type { StoredPublicRun } from '@/types';

// Outside a request, Next's request APIs throw: the store read is let through as it is.
vi.mock('next/server', () => ({ after: () => undefined, connection: async () => undefined }));

const ENVIRONMENT = { folder: '' };

beforeAll(async () => {
  ENVIRONMENT.folder = await mkdtemp(join(tmpdir(), 'lurka-sitemap-'));
  vi.stubEnv('LURKA_CACHE_DIR', ENVIRONMENT.folder);
  vi.stubEnv('LURKA_TEST_FIXTURES', 'true');
  vi.stubEnv('APP_BASE_URL', 'https://lurka.example');
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(ENVIRONMENT.folder, { recursive: true, force: true });
});

describe('the sitemap', () => {
  it('lists every guide beside the home page and the leaderboard', async () => {
    const { default: sitemap } = await import('./sitemap');

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toEqual([
      'https://lurka.example',
      'https://lurka.example/leaderboard',
      ...GUIDES.map((guide) => `https://lurka.example/guides/${guide.slug}`)
    ]);
  });

  it('lists a finished read whatever started it, a seed read included', async () => {
    const { getResultStore } = await import('@/server/store/resultStore');
    const { default: sitemap } = await import('./sitemap');
    const store = getResultStore();
    const summary = buildPostSummary(6, 34);
    await store.write<StoredPublicRun>('public:1000', { status: 'done', result: summary });
    await store.prepend('public-index', '1000', 400);

    const entries = await sitemap();

    expect(entries).toContainEqual(
      expect.objectContaining({
        url: 'https://lurka.example/p/x/1000',
        lastModified: summary.judgedAt
      })
    );
  });

  it('leaves out an answer nobody engaged with', async () => {
    const { getResultStore } = await import('@/server/store/resultStore');
    const { default: sitemap } = await import('./sitemap');
    const store = getResultStore();
    await store.write<StoredPublicRun>('public:1001', {
      status: 'done',
      result: buildPostSummary(0, 0)
    });
    await store.prepend('public-index', '1001', 400);

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).not.toContain('https://lurka.example/p/x/1001');
  });

  it('lists an author once two of their answered posts had someone engage', async () => {
    const { getResultStore } = await import('@/server/store/resultStore');
    const { default: sitemap } = await import('./sitemap');
    const store = getResultStore();
    const summary = buildPostSummary(3, 20);
    await store.write<StoredPublicRun>('public:1002', {
      status: 'done',
      result: { ...summary, post: { ...summary.post, postID: '1002' } }
    });
    await store.prepend('public-index', '1002', 400);

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain('https://lurka.example/by/x/acme');
  });
});
