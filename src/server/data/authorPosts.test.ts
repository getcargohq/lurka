import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildPostSummary } from '@/lib/testFixtures';
import type { PostCard, PostSummary, StoredPublicRun } from '@/types';

// Outside a request, Next's request APIs throw: the store read is let through as it is.
vi.mock('next/server', () => ({ after: () => undefined, connection: async () => undefined }));

const ENVIRONMENT = { folder: '' };

beforeAll(async () => {
  ENVIRONMENT.folder = await mkdtemp(join(tmpdir(), 'lurka-authors-'));
  vi.stubEnv('LURKA_CACHE_DIR', ENVIRONMENT.folder);
  vi.stubEnv('LURKA_TEST_FIXTURES', 'true');
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(ENVIRONMENT.folder, { recursive: true, force: true });
});

function buildRead(post: Partial<PostCard>, couldBuy: number, engaged: number): PostSummary {
  const summary = buildPostSummary(couldBuy, engaged);
  return { ...summary, post: { ...summary.post, ...post } };
}

async function storeAnswer(summary: PostSummary): Promise<void> {
  const { getResultStore } = await import('@/server/store/resultStore');
  await getResultStore().write<StoredPublicRun>(`public:${summary.post.postID}`, {
    status: 'done',
    result: summary
  });
}

describe('an author’s list of posts', () => {
  it('keeps every finished read, and lists the author in search from the second engaged post', async () => {
    const { getAuthorSummaries, getListedAuthorHandles, recordAuthorPosts } = await import(
      './authorPosts'
    );
    const first = buildRead({ postID: '2001', authorHandle: 'Northfold' }, 3, 30);
    const second = buildRead({ postID: '2002', authorHandle: 'northfold' }, 5, 50);
    await storeAnswer(first);
    await storeAnswer(second);

    await recordAuthorPosts(first.post.authorHandle, [first]);
    expect(await getListedAuthorHandles()).not.toContain('northfold');

    await recordAuthorPosts(second.post.authorHandle, [second]);
    expect((await getAuthorSummaries('NORTHFOLD')).map((summary) => summary.post.postID)).toEqual([
      '2002',
      '2001'
    ]);
    expect(await getListedAuthorHandles()).toContain('northfold');
  });

  it('keeps a post on its author’s page after it leaves the public index', async () => {
    const { getResultStore } = await import('@/server/store/resultStore');
    const { getAuthorOverview } = await import('./publicResults');
    await getResultStore().write<string[]>('public-index', []);

    const author = await getAuthorOverview('northfold');

    expect(author !== null ? author.posts.map((entry) => entry.post.postID) : []).toEqual([
      '2002',
      '2001'
    ]);
  });

  it('takes in an indexed post from before the lists existed, and keeps it', async () => {
    const { getResultStore } = await import('@/server/store/resultStore');
    const { getAuthorSummaries } = await import('./authorPosts');
    const { getAuthorOverview } = await import('./publicResults');
    const older = buildRead({ postID: '2003', authorHandle: 'ledgerline' }, 1, 12);
    await storeAnswer(older);
    await getResultStore().prepend('public-index', '2003', 400);

    const author = await getAuthorOverview('ledgerline');

    expect(author !== null ? author.posts.length : 0).toBe(1);
    expect((await getAuthorSummaries('ledgerline')).map((summary) => summary.post.postID)).toEqual([
      '2003'
    ]);
  });

  it('lists in the sitemap an author only the stored list still has', async () => {
    vi.stubEnv('APP_BASE_URL', 'https://lurka.example');
    const { default: sitemap } = await import('@/app/sitemap');

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain('https://lurka.example/by/x/northfold');
  });

  it('links a result page to its author only once there is more than that post', async () => {
    const { getAuthorLink } = await import('./publicResults');

    expect(await getAuthorLink('Northfold')).toEqual({ path: '/by/x/northfold', postCount: 2 });
    expect(await getAuthorLink('ledgerline')).toBeNull();
    expect(await getAuthorLink('')).toBeNull();
  });
});
