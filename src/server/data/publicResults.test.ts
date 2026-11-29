import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
// Outside a request, Next's request APIs throw: the visitor's address is a fixed header, and
// the read that runs after the response is not run at all.
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.7' })
}));
vi.mock('next/server', () => ({ after: () => undefined, connection: async () => undefined }));

const environment = { folder: '' };

beforeAll(async () => {
  environment.folder = await mkdtemp(join(tmpdir(), 'lurka-public-'));
  vi.stubEnv('LURKA_CACHE_DIR', environment.folder);
  vi.stubEnv('LURKA_TEST_FIXTURES', 'true');
  vi.stubEnv('PUBLIC_VISITOR_DAILY_CAP', '0');
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(environment.folder, { recursive: true, force: true });
});

describe('starting a public read', () => {
  it('holds a visitor to their own daily cap, and lets the reply bot past it', async () => {
    const { startPublicRead, visitorCapMessage } = await import('./publicResults');

    expect(await startPublicRead('1111111', 'visitor')).toEqual({
      outcome: 'refused',
      message: visitorCapMessage
    });
    expect(await startPublicRead('1111111', 'bot')).toEqual({ outcome: 'started' });
  });
});
