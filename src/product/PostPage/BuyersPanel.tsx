import { Button } from '@cargo-ai/ui/primitives/button';
import { RunningNotice } from '@/product/RunningNotice';
import type { WorkspaceResult } from '@/types';
import { AutoUnlock } from './AutoUnlock';
import { LockedBuyers } from './LockedBuyers';
import { UnlockedBuyers } from './UnlockedBuyers';

export type BuyersAccess =
  | { outcome: 'signedOut'; signInHref: string }
  | { outcome: 'needsWorkspace'; onboardingHref: string }
  | { outcome: 'ready'; result: WorkspaceResult; crmName: string | null };

type BuyersPanelProps = {
  postID: string;
  buyerCount: number;
  access: BuyersAccess;
};

/** The list itself: locked signed out, unlocked on the same page once signed in. */
export const BuyersPanel = ({ postID, buyerCount, access }: BuyersPanelProps) => {
  if (access.outcome === 'signedOut') {
    return <LockedBuyers buyerCount={buyerCount} signInHref={access.signInHref} />;
  }
  if (access.outcome === 'needsWorkspace') {
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">One step left: pick your Cargo workspace</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The list and its work emails are kept there, on its credits.
          </p>
        </div>
        <Button asChild>
          <a href={access.onboardingHref}>Pick the workspace</a>
        </Button>
      </section>
    );
  }
  const { result } = access;
  if (result.outcome === 'done') {
    return <UnlockedBuyers analysis={result.analysis} crmName={access.crmName} />;
  }
  if (result.outcome === 'running') {
    return (
      <RunningNotice title="Unlocking the list in your workspace" progress={result.progress} />
    );
  }
  if (result.outcome === 'failed') {
    return (
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
        <p className="text-sm text-destructive">{result.message}</p>
        <AutoUnlock postID={postID} />
      </section>
    );
  }
  return <AutoUnlock postID={postID} />;
};
