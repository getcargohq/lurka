'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

type AutoRefreshProps = {
  /** How often the page asks the server again while something is still on its way. */
  everyMilliseconds?: number;
  /** Once it is done, the address loses its demo replay marker, so a reload shows the answer. */
  cleanPath?: string;
};

/** Refreshes the server-rendered page on a timer: how a read in progress streams in. */
export const AutoRefresh = ({ everyMilliseconds, cleanPath }: AutoRefreshProps) => {
  const router = useRouter();
  useEffect(() => {
    if (everyMilliseconds === undefined) return;
    const timer = window.setInterval(() => router.refresh(), everyMilliseconds);
    return () => window.clearInterval(timer);
  }, [router, everyMilliseconds]);
  useEffect(() => {
    if (
      cleanPath !== undefined &&
      window.location.pathname + window.location.search !== cleanPath
    ) {
      window.history.replaceState(null, '', cleanPath);
    }
  }, [cleanPath]);
  return null;
};
