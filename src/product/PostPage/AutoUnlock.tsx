'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { RunningNotice } from '@/product/RunningNotice';
import { unlockBuyers } from '@/server/actions/read';

/** Signed in and back on the page: unlocking starts on its own, once. */
export const AutoUnlock = ({ postID }: { postID: string }) => {
  const router = useRouter();
  const hasStarted = useRef(false);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (hasStarted.current === true) return;
    hasStarted.current = true;
    void unlockBuyers(postID, '').then((result) => {
      if (result.isOk === false) {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  }, [postID, router]);

  if (error !== undefined) {
    return <p className="rounded-2xl border bg-card p-5 text-sm text-destructive">{error}</p>;
  }
  return <RunningNotice title="Unlocking the list in your workspace" progress={null} />;
};
