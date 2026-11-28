'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { fetchSettings } from '@/client/requests';
import { signInPath, todayPath } from '@/lib/routes';
import { AppMark } from '@/product/AppShell/AppMark';
import { chooseWorkspace, listWorkspaces, setUpWorkspace } from '@/server/actions/onboarding';
import type { Settings, WorkspacePage } from '@/types';
import { Loading } from './Loading';
import { SignalsStep } from './SignalsStep';
import { type OnboardingStep, Steps } from './Steps';
import { WorkspaceStep } from './WorkspaceStep';

type OnboardingProps = {
  firstName: string;
  initialStep: OnboardingStep;
  /** Read already when onboarding opens on the signals step. */
  initialSettings: Settings | null;
  isDemo: boolean;
};

/**
 * Two steps: pick or create the workspace, then the signals to start with.
 * Picking a workspace where Tiltly is not yet adds what it needs there
 * first; a workspace already looking out for something goes straight to Today.
 */
export const Onboarding = ({
  firstName,
  initialStep,
  initialSettings,
  isDemo
}: OnboardingProps) => {
  const router = useRouter();
  const [step, setStep] = useState(initialStep);
  const [workspaces, setWorkspaces] = useState<WorkspacePage | undefined>(undefined);
  const [selectedUuid, setSelectedUuid] = useState<string | undefined>(undefined);
  const [settings, setSettings] = useState(initialSettings);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const openToday = useCallback(() => {
    router.push(todayPath);
    router.refresh();
  }, [router]);

  const pickWorkspace = useCallback(
    async (workspaceUuid: string) => {
      setError(undefined);
      const chosen = await chooseWorkspace(workspaceUuid);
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
      const loaded = await fetchSettings();
      if (loaded.signals.length > 0) {
        openToday();
        return;
      }
      setSettings(loaded);
      setStep('signals');
    },
    [openToday]
  );

  useEffect(() => {
    if (isDemo === true) return;
    listWorkspaces('')
      .then((result) => {
        if (result.outcome === 'signedOut') {
          window.location.assign(signInPath);
          return;
        }
        setWorkspaces(result);
        setSelectedUuid(result.selectedUuid);
      })
      .catch(() => setError('Cargo did not answer. Reload to try again.'));
  }, [isDemo]);

  return (
    <main className="min-h-svh bg-background px-4 py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
        <header className="flex flex-col gap-4">
          {/* Sign out is here too: someone signed in with the wrong account
              should not have to finish onboarding to switch. */}
          <div className="flex items-center justify-between">
            <AppMark />
            {isDemo === false ? (
              <Button asChild variant="ghost" size="sm" className="-mr-3 text-muted-foreground">
                <a href="/auth/logout">
                  <LogOutIcon />
                  Sign out
                </a>
              </Button>
            ) : null}
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {firstName !== '' ? `Welcome, ${firstName}.` : 'Welcome.'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Tiltly works in one Cargo workspace. Pick it once; you can switch any time.
            </p>
          </div>
          <Steps step={step} />
        </header>
        {error !== undefined ? <p className="text-sm text-destructive">{error}</p> : null}
        {step === 'workspace' ? (
          <WorkspaceStep
            workspaces={workspaces}
            selectedUuid={selectedUuid}
            onPick={pickWorkspace}
          />
        ) : null}
        {isSettingUp === true ? (
          <Loading text="Adding what Tiltly needs to the workspace. This takes up to a minute." />
        ) : null}
        {step === 'signals' && settings !== null ? (
          <SignalsStep settings={settings} onBack={() => setStep('workspace')} onDone={openToday} />
        ) : null}
        {step === 'signals' && settings === null ? <Loading text="Reading your settings…" /> : null}
      </div>
    </main>
  );
};
