import 'server-only';
import type { Api } from '@cargo-ai/api';
import {
  zodDeletedPosts,
  zodReadPost,
  zodStoredPosts,
  zodStoredSellsTo
} from '../../../lib/validators';
import type { DeletedPost, ReadPost } from '../../../types';
import { getAppMetaStore } from './appMetaStore';

/** The signed-in list of posts, kept in the Cargo app meta, as Tiltly keeps its settings. */
const POSTS_KEY = 'posts';

/** The posts list keeps the latest ones only. */
export const POSTS_LIMIT = 50;

export async function getReadPosts(api: Api): Promise<ReadPost[]> {
  const stored = zodStoredPosts.parse(await getAppMetaStore(api).get(POSTS_KEY));
  return stored.posts.flatMap((value) => {
    const parsed = zodReadPost.safeParse(value);
    return parsed.success === true ? [parsed.data] : [];
  });
}

/** Puts a post first in the list, replacing an earlier read of the same post. */
function addReadPost(posts: ReadPost[], added: ReadPost): ReadPost[] {
  return [added, ...posts.filter((entry) => entry.post.postID !== added.post.postID)].slice(
    0,
    POSTS_LIMIT
  );
}

export async function rememberReadPost(api: Api, added: ReadPost): Promise<void> {
  const posts = addReadPost(await getReadPosts(api), added);
  await getAppMetaStore(api).set(POSTS_KEY, { posts });
}

export async function forgetReadPost(api: Api, postID: string): Promise<void> {
  const posts = (await getReadPosts(api)).filter((entry) => entry.post.postID !== postID);
  await getAppMetaStore(api).set(POSTS_KEY, { posts });
}

/**
 * Posts deleted in the app. Their model rows are removed too, but Cargo keeps returning them
 * for up to a minute, so a post only the model lists (the command line's) would come back.
 */
const DELETED_POSTS_KEY = 'deletedPosts';

export async function getDeletedPosts(api: Api): Promise<DeletedPost[]> {
  return zodDeletedPosts.parse(await getAppMetaStore(api).get(DELETED_POSTS_KEY)).posts;
}

export async function rememberDeletedPost(api: Api, postID: string): Promise<void> {
  const kept = (await getDeletedPosts(api)).filter((deleted) => deleted.postID !== postID);
  const posts = [{ postID, deletedAt: new Date().toISOString() }, ...kept].slice(0, POSTS_LIMIT);
  await getAppMetaStore(api).set(DELETED_POSTS_KEY, { posts });
}

/** What the user sells, and to whom: when set, every read is sorted for it. */
const SELLS_TO_KEY = 'sellsTo';

export async function getDefaultSellsTo(api: Api): Promise<string> {
  return zodStoredSellsTo.parse(await getAppMetaStore(api).get(SELLS_TO_KEY)).sellsTo;
}

export async function saveDefaultSellsTo(api: Api, sellsTo: string): Promise<void> {
  await getAppMetaStore(api).set(SELLS_TO_KEY, { sellsTo });
}
