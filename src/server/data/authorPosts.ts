import 'server-only';
import { buildAuthorOverview, checkIsAuthorIndexable } from '../../lib/authors';
import { PUBLIC_CONFIG } from '../../lib/lurkaConfig';
import { normalizeHandle } from '../../lib/records';
import type { PostSummary } from '../../types';
import { getResultStore } from '../store/resultStore';
import { authorPostsKey, PUBLIC_AUTHORS_KEY } from './publicKeys';
import { getPublicSummaries } from './publicSummaries';

/** The ids of one author's finished public reads that their list kept, newest first. */
export async function getAuthorPostIDs(handle: string): Promise<string[]> {
  const postIDs = await getResultStore().get<string[]>(authorPostsKey(normalizeHandle(handle)));
  return postIDs !== null ? postIDs : [];
}

/** Every finished public read by one author that their list kept, newest first. */
export async function getAuthorSummaries(handle: string): Promise<PostSummary[]> {
  return getPublicSummaries(await getAuthorPostIDs(handle));
}

/** The authors whose page is listed in search, as `normalizeHandle` gives their handle. */
export async function getListedAuthorHandles(): Promise<string[]> {
  const handles = await getResultStore().get<string[]>(PUBLIC_AUTHORS_KEY);
  return handles !== null ? handles : [];
}

/**
 * Adds finished reads, newest first, to their author's list, and the author to the sitemap's list
 * once their page qualifies. It never throws: a read that finished stays finished, and a page
 * that fills a list in still renders, when the store refuses.
 */
export async function recordAuthorPosts(handle: string, added: PostSummary[]): Promise<void> {
  const key = normalizeHandle(handle);
  if (key === '' || added.length === 0) return;
  const store = getResultStore();
  try {
    const known = await getAuthorSummaries(key);
    for (const summary of [...added].reverse()) {
      await store.prepend(authorPostsKey(key), summary.post.postID, PUBLIC_CONFIG.authorPostCap);
    }
    const addedIDs = new Set(added.map((summary) => summary.post.postID));
    const kept = known.filter((summary) => addedIDs.has(summary.post.postID) === false);
    const author = buildAuthorOverview([...added, ...kept], key);
    if (author !== null && checkIsAuthorIndexable(author) === true) {
      await store.prepend(PUBLIC_AUTHORS_KEY, key, PUBLIC_CONFIG.indexedAuthorCap);
    }
  } catch (error) {
    console.warn(`The author list of ${key} was not updated: ${String(error)}`);
  }
}
