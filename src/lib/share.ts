import type { PostSummary } from '../types';
import { formatCount } from './format';

/**
 * The post on X: it tags the post's author, so checking someone else's launch reaches them
 * (and they come to see who their buyers are). It reads the same when the author shares it.
 */
export function buildShareText(summary: PostSummary): string {
  const buyers = `${formatCount(summary.breakdown.couldBuy)} could buy.`;
  const author = `@${summary.post.authorHandle}`;
  const headline =
    summary.post.viewCount > 0
      ? `${formatCount(summary.post.viewCount)} views on ${author}’s post. ${buyers}`
      : `${formatCount(summary.counts.engaged)} people engaged with ${author}’s post. ${buyers}`;
  return `${headline}\n\nLurka read everyone who engaged. Find buyers engaged with your posts:`;
}
