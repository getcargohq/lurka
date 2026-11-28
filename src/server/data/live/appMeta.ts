import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { ReadPost } from '../../../types';

/** The signed-in history, kept in the Cargo app meta, as Tiltly keeps its settings. */
const metaKeys = { posts: 'posts' } as const;

/** The posts list keeps the latest ones only. */
export const readPostsLimit = 50;

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && Array.isArray(value) === false
    ? (value as Record<string, unknown>)
    : {};
}

function isReadPost(value: unknown): value is ReadPost {
  const record = asRecord(value);
  return (
    typeof asRecord(record.post).postID === 'string' &&
    typeof record.buyerCount === 'number' &&
    typeof record.peopleCount === 'number' &&
    typeof record.sellsTo === 'string' &&
    typeof record.judgedAt === 'string'
  );
}

export async function readReadPosts(api: Api): Promise<ReadPost[]> {
  const stored = asRecord(await api.oauth.meta.get(metaKeys.posts)).posts;
  return Array.isArray(stored) === true ? (stored as unknown[]).filter(isReadPost) : [];
}

/** Puts a post first in the list, replacing an earlier read of the same post. */
export function addReadPost(posts: ReadPost[], added: ReadPost): ReadPost[] {
  return [added, ...posts.filter((entry) => entry.post.postID !== added.post.postID)].slice(
    0,
    readPostsLimit
  );
}

export async function rememberReadPost(api: Api, added: ReadPost): Promise<void> {
  const posts = addReadPost(await readReadPosts(api), added);
  await api.oauth.meta.set({ key: metaKeys.posts, value: { posts } });
}
