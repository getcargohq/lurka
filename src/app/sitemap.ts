import type { MetadataRoute } from 'next';
import { GUIDES } from '@/lib/guides';
import { buildGuidePath, buildResultPath } from '@/lib/routes';
import { getAppURL } from '@/server/cargo/settings';
import { getIndexablePublicPosts } from '@/server/data/publicResults';

/** The home page, the leaderboard, the guides and every answered public post someone engaged with. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appURL = getAppURL();
  if (appURL === undefined) return [];
  const posts = await getIndexablePublicPosts();
  return [
    { url: appURL, changeFrequency: 'daily', priority: 1 },
    { url: `${appURL}/leaderboard`, changeFrequency: 'hourly', priority: 0.8 },
    ...GUIDES.map((guide) => ({
      url: `${appURL}${buildGuidePath(guide.slug)}`,
      changeFrequency: 'monthly' as const,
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
