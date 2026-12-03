'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { useEffect } from 'react';

const RETRY_MILLISECONDS = 3000;

/**
 * A page that failed to load, kept inside the frame around it. Pages that refresh every few
 * seconds while a read runs must not vanish when one refresh is lost on the network, so it
 * tries again by itself.
 */
export const RetryingError = ({ retry }: { retry: () => void }) => {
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
};
