'use client';

import { useRouter } from 'next/navigation';
import { buildResultPath } from '@/lib/routes';
import { PostComposer } from '@/product/PostComposer';
import { findBuyers } from '@/server/actions/read';

/** The way in: paste a post, and its result page opens and fills in live. */
export const LandingComposer = () => {
  const router = useRouter();
  return (
    <PostComposer
      onSubmit={findBuyers}
      onStarted={(postID) => router.push(buildResultPath(postID))}
      chip={
        <span className="text-xs text-muted-foreground">
          Reads replies, reposts and quotes. Nothing is sent to anyone.
        </span>
      }
    />
  );
};
