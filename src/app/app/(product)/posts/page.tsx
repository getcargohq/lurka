import type { Metadata } from 'next';
import { getPostsStats } from '@/lib/board';
import { formatCompact, formatCount, formatPercent, formatShortDate } from '@/lib/format';
import { PageFrame } from '@/product/PageFrame';
import { PostComposer, PostsTable } from '@/product/PostsScreen';
import { StatWindows } from '@/product/StatWindows';
import { getNow, getReadPosts } from '@/server/data/workspaceData';
import { requireReadyViewer } from '@/server/guard';

export const metadata: Metadata = { title: 'Posts' };

export const maxDuration = 800;

export default async function PostsRoute() {
  await requireReadyViewer();
  const [posts, now] = await Promise.all([getReadPosts(), getNow()]);
  const stats = getPostsStats(posts);
  return (
    <PageFrame
      section="Posts"
      title="Posts"
      count={posts.length}
      description="Every post you checked, by how many people who could buy it reached."
    >
      <PostComposer />
      <StatWindows
        stats={[
          { label: 'Posts checked', value: formatCount(stats.postsChecked) },
          {
            label:
              stats.bestPost !== null
                ? `Best post: ${formatShortDate(stats.bestPost.createdAt, now)}`
                : 'Best post',
            value: stats.bestPost !== null ? formatCount(stats.bestPost.buyerCount) : '0',
            isBuyer: true
          },
          { label: 'Average who could buy', value: formatPercent(stats.averageShare) },
          { label: 'Views', value: formatCompact(stats.views) }
        ]}
      />
      <PostsTable posts={posts} now={now} />
    </PageFrame>
  );
}
