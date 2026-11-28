'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Refreshes the server-rendered page on a timer: how a read in progress streams in. */
export const AutoRefresh = ({ everyMilliseconds }: { everyMilliseconds: number }) => {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), everyMilliseconds);
    return () => window.clearInterval(timer);
  }, [router, everyMilliseconds]);
  return null;
};
