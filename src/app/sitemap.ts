import type { MetadataRoute } from 'next';
import { getAppURL } from '@/server/cargo/settings';
import { getAnsweredPublicPosts } from '@/server/data/publicResults';

/** The home page, the leaderboard and every answered public post. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appURL = getAppURL();
  if (appURL === undefined) return [];
  const posts = await getAnsweredPublicPosts();
  return [
    { url: appURL, changeFrequency: 'daily', priority: 1 },
    { url: `${appURL}/leaderboard`, changeFrequency: 'hourly', priority: 0.8 },
    ...posts.map((post) => ({
      url: `${appURL}/p/${post.postID}`,
      lastModified: post.judgedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6
    }))
  ];
}
