import { Button } from '@cargo-ai/ui/primitives/button';
import { ExternalLinkIcon } from 'lucide-react';
import { formatCredits, formatDay } from '@/lib/format';
import { Window } from '@/product/Window';
import type { Credits } from '@/types';
import { useBuyCredits } from '../AppShell/useBuyCredits';

const CARGO_APP_URL = 'https://app.getcargo.io';

/**
 * The workspace at a glance, as in Olna: its name, what it has left to spend, the way to
 * another workspace, and to Cargo, where plans and everything else are managed.
 */
export const WorkspaceCard = ({ name, credits }: { name: string; credits: Credits | null }) => (
  <Window label="workspace" bodyClassName="flex flex-col gap-4 p-5 font-sans text-base">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="font-medium">{name}</h2>
        <p className="text-sm text-muted-foreground">
          The Cargo workspace Lurka runs in. Plans and members are managed in Cargo.
        </p>
      </div>
      <Button asChild variant="outline" size="sm">
        <a href={CARGO_APP_URL} target="_blank" rel="noreferrer">
          Open in Cargo <ExternalLinkIcon className="size-3.5" />
        </a>
      </Button>
    </div>
    <div className="flex flex-col gap-3 border-t pt-4">
      {credits !== null ? (
        <CreditsLeft credits={credits} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Credits are shown to the workspace&apos;s admins.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <a href="/app/onboarding">Switch workspace</a>
        </Button>
        {credits !== null ? <BuyCreditsButton buyURL={credits.buyURL} /> : null}
      </div>
    </div>
  </Window>
);

const BuyCreditsButton = ({ buyURL }: { buyURL: string }) => {
  const buy = useBuyCredits(buyURL);
  return (
    <Button variant="ghost" size="sm" onClick={buy}>
      Buy credits <ExternalLinkIcon className="size-3.5" />
    </Button>
  );
};

/** What the workspace has left to spend, and how much of the plan is used, as in Olna. */
const CreditsLeft = ({ credits }: { credits: Credits }) => {
  const hasPlan = credits.planIncluded > 0;
  const used = Math.max(credits.planIncluded - credits.planRemaining, 0);
  const share = hasPlan === true ? Math.min((used / credits.planIncluded) * 100, 100) : 0;
  const refillsOn = formatDay(credits.resetsAt);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">Credits</span>
        {refillsOn !== '' ? (
          <span className="text-xs text-muted-foreground">Refills {refillsOn}</span>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground tabular-nums">
          {formatCredits(credits.left)}
        </span>{' '}
        credits left.
      </p>
      {hasPlan === true ? (
        <>
          {credits.additional === 0 ? (
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-foreground" style={{ width: `${share}%` }} />
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {formatCredits(used)} of {formatCredits(credits.planIncluded)} plan credits used this
            period
            {credits.left > credits.planRemaining ? '; the rest are bought and do not reset' : ''}.
          </p>
        </>
      ) : null}
    </div>
  );
};
