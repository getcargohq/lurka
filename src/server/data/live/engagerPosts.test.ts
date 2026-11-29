import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { getModelReadPosts } from './engagerPosts';

function buildGroupRow(postID: string, judgedAt: string, extra: Record<string, unknown> = {}) {
  return {
    post_id: postID,
    judged_at: judgedAt,
    source: 'cli',
    post_text: `Post ${postID}`,
    post_created_at: '2026-11-20T16:00:00.000Z',
    post_view_count: 1000,
    post_reply_count: 3,
    post_repost_count: 2,
    post_quote_count: 1,
    post_author_handle: 'launcher',
    post_author_name: 'Launcher',
    post_author_image_url: '',
    engaged_count: 40,
    sells_to: 'a CRM for small agencies',
    people_count: 12,
    buyer_count: 4,
    ...extra
  };
}

/** Cargo's storage SQL, as `query.execute` answers: the one slice the reader uses. */
function buildApi(rows: unknown[]) {
  const queries: string[] = [];
  const api = {
    storage: {
      query: {
        execute: async ({ query }: { query: string }) => {
          queries.push(query);
          return { rows };
        }
      }
    }
  } as unknown as Api;
  return { api, queries };
}

describe('getModelReadPosts', () => {
  it('lists each post once, from its latest read, newest first, in one grouped query', async () => {
    const { api, queries } = buildApi([
      buildGroupRow('200', '2026-11-22T09:00:00.000Z', { people_count: '30', buyer_count: '6' }),
      buildGroupRow('100', '2026-11-21T12:00:00.000Z'),
      buildGroupRow('200', '2026-11-20T09:00:00.000Z', { people_count: 5 })
    ]);

    const posts = await getModelReadPosts(api);

    expect(queries).toHaveLength(1);
    expect(queries[0]).toContain('GROUP BY post_id, judged_at');
    expect(posts.map((entry) => [entry.post.postID, entry.judgedAt, entry.peopleCount])).toEqual([
      ['200', '2026-11-22T09:00:00.000Z', 30],
      ['100', '2026-11-21T12:00:00.000Z', 12]
    ]);
    expect(posts[1]).toEqual({
      post: {
        postID: '100',
        text: 'Post 100',
        createdAt: '2026-11-20T16:00:00.000Z',
        viewCount: 1000,
        replyCount: 3,
        repostCount: 2,
        quoteCount: 1,
        authorHandle: 'launcher',
        authorName: 'Launcher',
        authorImageURL: ''
      },
      buyerCount: 4,
      peopleCount: 12,
      engagedCount: 40,
      sellsTo: 'a CRM for small agencies',
      judgedAt: '2026-11-21T12:00:00.000Z'
    });
  });

  it('skips reads saved before rows carried their post', async () => {
    const { api } = buildApi([
      buildGroupRow('300', '2026-11-19T09:00:00.000Z', { source: null, post_text: null }),
      buildGroupRow('100', '2026-11-21T12:00:00.000Z')
    ]);

    const posts = await getModelReadPosts(api);

    expect(posts.map((entry) => entry.post.postID)).toEqual(['100']);
  });
});
