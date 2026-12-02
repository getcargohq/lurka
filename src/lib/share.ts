import type { PostSummary } from '../types';
import { formatCount, pluralize } from './format';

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

/**
 * The link card's line under its title, for someone who has never heard of Lurka: whose post,
 * how far it reached, and what the read found.
 */
export function buildShareDescription(summary: PostSummary): string {
  const author = `@${summary.post.authorHandle}`;
  const engaged = pluralize(summary.counts.engaged, 'person', 'people');
  const reach =
    summary.post.viewCount > 0
      ? `${author}’s post on X drew ${formatCount(summary.post.viewCount)} views and ${engaged} who engaged.`
      : `${engaged} engaged with ${author}’s post on X.`;
  return `${reach} Lurka read each one: ${formatCount(summary.breakdown.couldBuy)} could buy.`;
}
