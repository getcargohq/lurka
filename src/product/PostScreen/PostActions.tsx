import { describeReadAge } from '@/lib/format';
import { PostMenu } from './PostMenu';
import { RefreshPostButton } from './RefreshPostButton';

type PostActionsProps = {
  postID: string;
  /** When the post was last read, for "Read 3d ago". */
  judgedAt: string;
  now: number;
};

/** A read post's actions, on the back link's line: how old the read is, read again, the menu. */
export const PostActions = ({ postID, judgedAt, now }: PostActionsProps) => (
  <>
    <span className="mr-1 hidden font-mono text-xs text-muted-foreground sm:inline">
      {describeReadAge(judgedAt, now)}
    </span>
    <RefreshPostButton postID={postID} />
    <PostMenu postID={postID} />
  </>
);
