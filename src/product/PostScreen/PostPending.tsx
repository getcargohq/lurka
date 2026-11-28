import { appPostsPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import { PostReading } from '@/product/PostReading';
import type { PostCard, ReadProgress } from '@/types';

type PostPendingProps = {
  post: PostCard | null;
  progress: ReadProgress | null;
  /** Set when the read stopped: what went wrong, in plain words. */
  failure: string | null;
  now: number;
};

/** A post the workspace is still reading, live as on the public page, or could not read. */
export const PostPending = ({ post, progress, failure, now }: PostPendingProps) => (
  <PageFrame section="Post" back={{ href: appPostsPath, label: 'Posts' }}>
    {failure !== null ? (
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-6" aria-live="polite">
        <h1 className="text-lg font-semibold">This post could not be read</h1>
        <p className="text-sm text-muted-foreground">{failure}</p>
      </section>
    ) : (
      <PostReading post={post} progress={progress} now={now} isInApp />
    )}
  </PageFrame>
);
