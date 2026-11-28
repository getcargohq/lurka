'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { LogOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { RealreachMark } from '@/product/Brand';
import { chooseWorkspace, listWorkspaces, setUpWorkspace } from '@/server/actions/onboarding';
import type { WorkspacePage } from '@/types';
import { Loading } from './Loading';
import { WorkspaceStep } from './WorkspaceStep';

type OnboardingScreenProps = {
  firstName: string;
  returnTo: string;
  signInHref: string;
};

/**
 * One step: the Cargo workspace the buyers list runs in. A workspace without Realreach gets
 * its one model first; then it goes back to the post it came from.
 */
export const OnboardingScreen = ({ firstName, returnTo, signInHref }: OnboardingScreenProps) => {
  const [workspaces, setWorkspaces] = useState<WorkspacePage | undefined>(undefined);
  const [selectedUuid, setSelectedUuid] = useState<string | undefined>(undefined);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const pickWorkspace = useCallback(
    async (workspaceUuid: string) => {
      setError(undefined);
      const chosen = await chooseWorkspace(workspaceUuid).catch(() => ({
        outcome: 'failed' as const
      }));
      if (chosen.outcome === 'failed') {
        setError('Cargo did not answer. Pick the workspace again.');
        return;
      }
      if (chosen.outcome === 'refused') {
        setError('Cargo did not open this workspace for you. Pick another one.');
        return;
      }
      setSelectedUuid(workspaceUuid);
      if (chosen.isDeployed === false) {
        setIsSettingUp(true);
        const outcome = await setUpWorkspace().catch(() => ({
          isDeployed: false as const,
          error: 'The setup stopped before it finished. Pick the workspace again.'
        }));
        setIsSettingUp(false);
        if (outcome.isDeployed === false) {
          setError(outcome.error);
          return;
        }
      }
      window.location.assign(returnTo);
    },
    [returnTo]
  );

  useEffect(() => {
    listWorkspaces('')
      .then((result) => {
        if (result.outcome === 'signedOut') {
          window.location.assign(signInHref);
          return;
        }
        setWorkspaces(result);
        setSelectedUuid(result.selectedUuid);
      })
      .catch(() => setError('Cargo did not answer. Reload to try again.'));
  }, [signInHref]);

  return (
    <main className="min-h-svh bg-background px-4 py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        <header className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <RealreachMark isTiled />
            <Button asChild variant="ghost" size="sm" className="-mr-3 text-muted-foreground">
              <a href="/auth/logout">
                <LogOut />
                Sign out
              </a>
            </Button>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {firstName !== '' ? `Welcome, ${firstName}.` : 'Welcome.'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              The buyers list runs in one Cargo workspace, on its credits. Pick it once.
            </p>
          </div>
        </header>
        {error !== undefined ? <p className="text-sm text-destructive">{error}</p> : null}
        <WorkspaceStep workspaces={workspaces} selectedUuid={selectedUuid} onPick={pickWorkspace} />
        {isSettingUp === true ? (
          <Loading text="Adding what Realreach needs to the workspace. This takes up to a minute." />
        ) : null}
      </div>
    </main>
  );
};
