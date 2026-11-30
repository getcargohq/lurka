'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { pageColumn } from '@/product/PageColumn';
import { checkPost } from '@/server/actions/posts';

/**
 * A shared link to a post nobody has checked yet starts its read on the first visit, so the
 * link works on its own. A refusal (the visitor's daily cap) is said in place of the reading screen.
 */
export const StartRead = ({ postID }: { postID: string }) => {
  const router = useRouter();
  const hasStarted = useRef(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (hasStarted.current === true) return;
    hasStarted.current = true;
    void checkPost(postID).then((result) => {
      if (result.isOk === false) {
        setError(result.message);
        return;
      }
      router.replace(result.data);
      router.refresh();
    });
  }, [postID, router]);
  if (error === null) return null;
  return (
    <p role="alert" className={`${pageColumn} pb-4 text-sm text-destructive`}>
      {error}
    </p>
  );
};
