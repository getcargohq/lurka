import type { MetadataRoute } from 'next';
import { GUIDES } from '@/lib/guides';
import { buildAuthorPath, buildGuidePath, buildResultPath } from '@/lib/routes';
import { getAppURL } from '@/server/cargo/settings';
import { getIndexableAuthors, getIndexablePublicPosts } from '@/server/data/publicResults';

/**
 * The home page, the leaderboard, the guides, every author with more than one answered post, and
 * every answered public post someone engaged with.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appURL = getAppURL();
  if (appURL === undefined) return [];
  const [posts, authors] = await Promise.all([getIndexablePublicPosts(), getIndexableAuthors()]);
  return [
    { url: appURL, changeFrequency: 'daily', priority: 1 },
    { url: `${appURL}/leaderboard`, changeFrequency: 'hourly', priority: 0.8 },
    ...GUIDES.map((guide) => ({
      url: `${appURL}${buildGuidePath(guide.slug)}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7
    })),
    ...authors.map((author) => ({
      url: `${appURL}${buildAuthorPath(author.handle)}`,
      lastModified: author.judgedAt !== null ? author.judgedAt : undefined,
      changeFrequency: 'daily' as const,
      priority: 0.7
    })),
    ...posts.map((post) => ({
      url: `${appURL}${buildResultPath(post.postID)}`,
      lastModified: post.judgedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6
    }))
  ];
}
