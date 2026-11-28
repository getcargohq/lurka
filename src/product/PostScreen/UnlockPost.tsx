'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { unlockPost } from '@/server/actions/posts';

/** Starts reading a post in the workspace when the user arrives on it from a public answer. */
export const UnlockPost = ({ postID, sellsTo }: { postID: string; sellsTo: string }) => {
  const router = useRouter();
  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current === true) return;
    hasStarted.current = true;
    void unlockPost(postID, sellsTo).then((result) => {
      if (result.isOk === false) {
        toast.error(result.message);
        return;
      }
      router.refresh();
    });
  }, [postID, sellsTo, router]);
  return null;
};
