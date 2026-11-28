import { Button } from '@cargo-ai/ui/primitives/button';
import { ExternalLinkIcon } from 'lucide-react';
import { formatCredits, formatDay } from '@/lib/format';
import { SectionCard } from '@/product/SectionCard';
import type { Credits, Settings } from '@/types';

type WorkspaceCardProps = {
  settings: Settings;
};

/**
 * The workspace at a glance, as Olna shows it: its name, what it has left to
 * spend, its usage, and the way to Cargo, where plans and everything else are
 * managed.
 */
export const WorkspaceCard = ({ settings }: WorkspaceCardProps) => {
  const { credits, workspaceURL } = settings;
  return (
    <SectionCard
      title={settings.workspaceName}
      description="The Cargo workspace Tiltly runs in. Plans and members are managed in Cargo."
      action={
        workspaceURL !== null ? (
          <Button asChild variant="outline" size="sm">
            <a href={workspaceURL} target="_blank" rel="noreferrer">
              Open in Cargo <ExternalLinkIcon className="size-3.5" />
            </a>
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3 border-t pt-4">
        {credits !== null ? (
          <CreditsLeft credits={credits} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Credits are shown to the workspace&apos;s admins.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {workspaceURL !== null ? (
            <Button asChild variant="outline" size="sm">
              <a href={`${workspaceURL}/settings/usage`} target="_blank" rel="noreferrer">
                See usage
              </a>
            </Button>
          ) : null}
          {credits !== null ? (
            <Button asChild variant="ghost" size="sm">
              <a href={credits.buyURL} target="_blank" rel="noreferrer">
                Plan and billing
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </SectionCard>
  );
};

type CreditsLeftProps = {
  credits: Credits;
};

/** What the workspace has left to spend, and how much of the plan is used. */
const CreditsLeft = ({ credits }: CreditsLeftProps) => {
  const hasPlan = credits.planIncluded > 0;
  const used = Math.max(credits.planIncluded - credits.planRemaining, 0);
  const share = hasPlan === true ? Math.min(used / credits.planIncluded, 1) : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">Credits</span>
        <span className="text-xs text-muted-foreground">Refills {formatDay(credits.resetsAt)}</span>
      </div>
      <p className="text-sm text-muted-foreground">
        <span className="font-medium tabular-nums text-foreground">
          {formatCredits(credits.left)}
        </span>{' '}
        credits left.
      </p>
      {hasPlan === true ? (
        <>
          {credits.additional === 0 ? (
            // Next to bought credits a full plan bar reads as an empty
            // workspace, so it shows only when the plan is all there is.
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full origin-left rounded-full bg-foreground"
                style={{ transform: `scaleX(${share})` }}
              />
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
