'use client';

import { useRouter } from 'next/navigation';
import { rememberPendingPost } from '@/client/pendingPost';
import { buildResultPath } from '@/lib/routes';
import { PostComposer } from '@/product/PostComposer';
import { findBuyers } from '@/server/actions/read';

/**
 * The hero's way in: paste a post, see its public result. What was pasted is kept, so after
 * signing in Home's composer starts with it, as Olna's AskComposer does.
 */
export const LandingComposer = () => {
  const router = useRouter();
  return (
    <PostComposer
      onSubmit={findBuyers}
      onStarted={(postID, postURL) => {
        rememberPendingPost(postURL);
        router.push(buildResultPath(postID));
      }}
      chip={
        <span className="text-xs text-muted-foreground">
          Reads replies, reposts and quotes. Nothing is sent to anyone.
        </span>
      }
    />
  );
};
