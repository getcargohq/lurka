import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { formatCount } from '@/lib/format';
import { appPostsPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import type { ReadProgress } from '@/types';

type PostPendingProps = {
  progress: ReadProgress | null;
  /** Set when the read stopped: what went wrong, in plain words. */
  failure: string | null;
};

/** A post the workspace is still reading, or could not read. */
export const PostPending = ({ progress, failure }: PostPendingProps) => (
  <PageFrame section="Post" back={{ href: appPostsPath, label: 'Posts' }}>
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-6" aria-live="polite">
      {failure !== null ? (
        <>
          <h1 className="text-lg font-semibold">This post could not be read</h1>
          <p className="text-sm text-muted-foreground">{failure}</p>
        </>
      ) : (
        <>
          <h1 className="flex items-center gap-2.5 text-lg font-semibold">
            <Spinner />
            Reading the post in your workspace
          </h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {progress !== null && progress.peopleCount > 0
              ? `Sorted ${formatCount(progress.sortedCount)} of ${formatCount(progress.peopleCount)} people, ${formatCount(progress.buyerCount)} could buy so far.`
              : 'Collecting replies, reposts and quotes.'}{' '}
            Usually under a minute. Work emails fill in afterwards.
          </p>
        </>
      )}
    </section>
  </PageFrame>
);
