import { getPendingGroups } from '@/lib/notBuyers';
import { appPostsPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import { ReadingView } from '@/product/ReadingView';
import { StateView } from '@/product/StateView';
import type { PostCard, ReadProgress } from '@/types';

type PostPendingProps = {
  postID: string;
  post: PostCard | null;
  progress: ReadProgress | null;
  /** Set when the read stopped: what went wrong, in plain words. */
  failure: string | null;
};

/** A post the workspace is still reading, live as on the public page, or could not read. */
export const PostPending = ({ postID, post, progress, failure }: PostPendingProps) => (
  <PageFrame section="Post" back={{ href: appPostsPath, label: 'Posts' }}>
    {failure !== null ? (
      <StateView
        postID={postID}
        post={post}
        title={
          <>
            This post
            <br />
            <span className="text-muted-foreground">could not be read.</span>
          </>
        }
        text={failure}
        jevLine="Could not read this post"
        groups={getPendingGroups(null, null)}
        saidNote="Nothing was read, and nothing was used"
        isInApp
      />
    ) : (
      <ReadingView postID={postID} post={post} progress={progress} isInApp />
    )}
  </PageFrame>
);
