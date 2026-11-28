'use client';

import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { describeProgress, measureProgress } from '@/lib/progress';
import type { ReadProgress } from '@/types';

const refreshMilliseconds = 2500;

type RunningNoticeProps = {
  title: string;
  progress: ReadProgress | null;
};

/** A read under way: where it is, live, looking again every few seconds until it is done. */
export const RunningNotice = ({ title, progress }: RunningNoticeProps) => {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), refreshMilliseconds);
    return () => window.clearInterval(timer);
  }, [router]);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5" aria-live="polite">
      <div className="flex items-center gap-2">
        <Spinner />
        <p className="font-semibold">{title}</p>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-foreground transition-all"
          style={{ width: `${Math.round(measureProgress(progress) * 100)}%` }}
        />
      </div>
      <p className="text-sm text-muted-foreground">{describeProgress(progress)}</p>
    </div>
  );
};
