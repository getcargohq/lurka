'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import type { ErrorInfo } from 'next/error';
import { useEffect } from 'react';

const RETRY_MILLISECONDS = 3000;

/**
 * A page of the app that failed to load, inside the app's own frame. A read in progress
 * refreshes every few seconds, and one refresh lost on the network must not take the page
 * away, so it tries again by itself.
 */
export default function ProductError({ retry }: ErrorInfo) {
  useEffect(() => {
    const timer = window.setTimeout(retry, RETRY_MILLISECONDS);
    return () => window.clearTimeout(timer);
  }, [retry]);
  return (
    <div className="flex flex-col items-start gap-4 px-6 py-12">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Lost touch with Lurka.</h1>
        <p className="mt-1 text-sm text-muted-foreground">Trying again in a moment.</p>
      </div>
      <Button size="sm" onClick={retry}>
        Try again now
      </Button>
    </div>
  );
}
