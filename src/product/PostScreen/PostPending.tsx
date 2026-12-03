import { getPendingGroups } from '@/lib/notBuyers';
import { APP_POSTS_PATH } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import { ReadingView } from '@/product/ReadingView';
import { StateView } from '@/product/StateView';
import type { PostCard, ReadProgress } from '@/types';
import { BuyCreditsButton } from './BuyCreditsButton';

type PostPendingProps = {
  postID: string;
  post: PostCard | null;
  progress: ReadProgress | null;
  /** Set when the read stopped: what went wrong, in plain words. */
  failure: string | null;
  /** Set when it stopped because the workspace has no credits left. */
  isOutOfCredits: boolean;
  /** Cargo's buy page, or null for someone Cargo shows no billing to. */
  buyURL: string | null;
};

/** A post the workspace is still reading, live as on the public page, or could not read. */
export const PostPending = ({
  postID,
  post,
  progress,
  failure,
  isOutOfCredits,
  buyURL
}: PostPendingProps) => (
  <PageFrame section="Post" back={{ href: APP_POSTS_PATH, label: 'Posts' }}>
    {failure !== null ? (
      <StateView
        postID={postID}
        post={post}
        title={
          isOutOfCredits === true ? (
            <>
              No credits left
              <br />
              <span className="text-muted-foreground">to read this post.</span>
            </>
          ) : (
            <>
              This post
              <br />
              <span className="text-muted-foreground">could not be read.</span>
            </>
          )
        }
        text={
          isOutOfCredits === true && buyURL === null
            ? 'Your workspace has no credits left. Ask an admin of the workspace to buy credits.'
            : failure
        }
        actions={
          isOutOfCredits === true && buyURL !== null ? (
            <BuyCreditsButton buyURL={buyURL} />
          ) : undefined
        }
        jevLine="Could not read this post"
        groups={getPendingGroups(null)}
        saidNote="Nothing was read, and nothing was used"
        isInApp
      />
    ) : (
      <ReadingView postID={postID} post={post} progress={progress} isInApp />
    )}
  </PageFrame>
);
