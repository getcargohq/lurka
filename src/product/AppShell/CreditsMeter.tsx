'use client';

import { CoinsIcon } from 'lucide-react';
import { formatCredits } from '@/lib/format';
import type { Credits } from '@/types';
import { useBuyCredits } from './useBuyCredits';

/** What the workspace can still spend, and where to get more. */
export const CreditsMeter = ({ credits }: { credits: Credits }) => {
  const buy = useBuyCredits(credits.buyURL);
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Credits</span>
        <button type="button" onClick={buy} className="font-medium text-foreground hover:underline">
          Buy credits
        </button>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CoinsIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-medium text-foreground tabular-nums">
            {formatCredits(credits.left)}
          </span>{' '}
          credits left
        </span>
      </p>
    </div>
  );
};
