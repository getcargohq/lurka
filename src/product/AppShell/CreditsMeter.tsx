import { CoinsIcon } from 'lucide-react';
import { formatCredits } from '@/lib/format';
import type { Credits } from '@/types';

/** What the workspace can still spend, and where to get more. */
export const CreditsMeter = ({ credits }: { credits: Credits }) => (
  <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">Credits</span>
      <a
        href={credits.buyURL}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-foreground hover:underline"
      >
        Upgrade plan
      </a>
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
