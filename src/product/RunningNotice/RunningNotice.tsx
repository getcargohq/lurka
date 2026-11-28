'use client';

import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const refreshMilliseconds = 4000;

type RunningNoticeProps = {
  title: string;
  description: string;
};

/** A read under way: says so, and looks again every few seconds until it is done. */
export const RunningNotice = ({ title, description }: RunningNoticeProps) => {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), refreshMilliseconds);
    return () => window.clearInterval(timer);
  }, [router]);
  return (
    <div className="flex items-start gap-3 rounded-2xl border bg-card p-5" aria-live="polite">
      <Spinner className="mt-0.5" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
};
