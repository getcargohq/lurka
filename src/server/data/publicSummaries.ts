import 'server-only';
import { withEngagedCount } from '../../lib/summary';
import type { PostSummary, StoredPublicRun } from '../../types';
import { getResultStore } from '../store/resultStore';
import { publicKey, publicPreviousKey } from './publicKeys';

/**
 * The answers of these posts, in their order, in two round trips at most. A post being refreshed
 * keeps its previous answer until the new one lands; a post with neither is left out.
 */
export async function getPublicSummaries(postIDs: string[]): Promise<PostSummary[]> {
  if (postIDs.length === 0) return [];
  const store = getResultStore();
  const results = await store.getMany<StoredPublicRun>(postIDs.map(publicKey));
  const refreshing = postIDs.filter((_postID, index) => {
    const result = results[index];
    return result !== undefined && result !== null && result.status !== 'done';
  });
  const previous =
    refreshing.length > 0
      ? await store.getMany<PostSummary>(refreshing.map(publicPreviousKey))
      : [];
  return postIDs.flatMap((postID, index) => {
    const result = results[index];
    if (result !== undefined && result !== null && result.status === 'done') {
      return [withEngagedCount(result.result)];
    }
    const kept = previous[refreshing.indexOf(postID)];
    return kept !== undefined && kept !== null ? [withEngagedCount(kept)] : [];
  });
}
