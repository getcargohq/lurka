import { CheckedAge } from '@/product/CheckedAge';
import { PostMenu } from './PostMenu';
import { RefreshPostButton } from './RefreshPostButton';

type PostActionsProps = {
  postID: string;
  /** When the post was last checked, for "Checked 3 days ago". */
  judgedAt: string;
  now: number;
};

/** A read post's actions, on the back link's line: when it was checked, read again, the menu. */
export const PostActions = ({ postID, judgedAt, now }: PostActionsProps) => (
  <>
    <span className="mr-1 hidden sm:inline">
      <CheckedAge judgedAt={judgedAt} now={now} />
    </span>
    <RefreshPostButton postID={postID} />
    <PostMenu postID={postID} />
  </>
);
