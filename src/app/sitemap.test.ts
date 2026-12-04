import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { GUIDES } from '@/lib/guides';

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
});
