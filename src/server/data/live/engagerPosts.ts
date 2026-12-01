import 'server-only';
import type { Api } from '@cargo-ai/api';
import { z } from 'zod';
import { zodEngagerPostRow } from '../../../lib/validators';
import type { ReadPost } from '../../../types';
import { ENGAGER_TABLE } from './engagerColumns';

/** Reads, not posts: a post read several times has a group per read, the latest kept. */
const READS_LIMIT = 1000;

/**
 * Every post the engagers model holds a read of, the latest read each, newest first: the posts
 * the command line saved, which the app's own posts list cannot hold. Reads saved before rows
 * carried their post are left out. Cargo reads lag writes by up to a minute.
 */
export async function getModelReadPosts(api: Api): Promise<ReadPost[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT post_id, judged_at, MAX(source) AS source, MAX(post_text) AS post_text, MAX(post_created_at) AS post_created_at, MAX(post_view_count) AS post_view_count, MAX(post_reply_count) AS post_reply_count, MAX(post_repost_count) AS post_repost_count, MAX(post_quote_count) AS post_quote_count, MAX(post_author_handle) AS post_author_handle, MAX(post_author_name) AS post_author_name, MAX(post_author_image_url) AS post_author_image_url, MAX(engaged_count) AS engaged_count, MAX(sells_to) AS sells_to, COUNT(*) AS people_count, SUM(CASE WHEN is_buyer = TRUE THEN 1 ELSE 0 END) AS buyer_count FROM ${ENGAGER_TABLE} WHERE source IS NOT NULL AND source != '' GROUP BY post_id, judged_at ORDER BY judged_at DESC LIMIT ${READS_LIMIT}`
  });
  const reads = z
    .array(z.unknown())
    .catch([])
    .parse(rows)
    .flatMap((row) => {
      const parsed = zodEngagerPostRow.safeParse(row);
      return parsed.success === true && parsed.data.judged_at !== ''
        ? [toReadPost(parsed.data)]
        : [];
    })
    .sort((left, right) => Date.parse(right.judgedAt) - Date.parse(left.judgedAt));
  const seen = new Set<string>();
  return reads.filter((entry) => {
    if (seen.has(entry.post.postID) === true) return false;
    seen.add(entry.post.postID);
    return true;
  });
}

function toReadPost(row: z.infer<typeof zodEngagerPostRow>): ReadPost {
  return {
    post: {
      postID: row.post_id,
      text: row.post_text,
      createdAt: row.post_created_at,
      viewCount: row.post_view_count,
      replyCount: row.post_reply_count,
      repostCount: row.post_repost_count,
      quoteCount: row.post_quote_count,
      authorHandle: row.post_author_handle,
      authorName: row.post_author_name,
      authorImageURL: row.post_author_image_url
    },
    buyerCount: row.buyer_count,
    peopleCount: row.people_count,
    engagedCount: Math.max(row.engaged_count, row.people_count),
    sellsTo: row.sells_to,
    judgedAt: row.judged_at
  };
}
