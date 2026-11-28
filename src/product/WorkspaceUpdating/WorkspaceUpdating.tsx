'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { todayPath } from '@/lib/routes';
import { AppMark } from '@/product/AppShell/AppMark';
import { Loading } from '@/product/Onboarding/Loading';
import { requestStateUpdate } from '@/product/requestStateUpdate';

/**
 * Shown while the workspace takes a version of Tiltly that adds or renames
 * models, which pages can't read until it is deployed. Runs the update, then
 * opens Today.
 */
export const WorkspaceUpdating = () => {
  const router = useRouter();
  const [hasFailed, setHasFailed] = useState(false);

  const update = useCallback(async () => {
    setHasFailed(false);
    const outcome = await requestStateUpdate();
    if (outcome !== null && outcome.isDeployed === false) {
      setHasFailed(true);
      return;
    }
    router.replace(todayPath);
  }, [router]);

  useEffect(() => {
    void update();
  }, [update]);

  return (
    <main className="min-h-svh bg-background px-4 py-12">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <AppMark />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Updating your workspace</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            This version of Tiltly needs a few changes in your Cargo workspace.
          </p>
        </div>
        {hasFailed === true ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-destructive">Tiltly could not update your workspace.</p>
            <Button size="sm" onClick={() => void update()}>
              Try again
            </Button>
          </div>
        ) : (
          <Loading text="This takes up to a minute." />
        )}
      </div>
    </main>
  );
};
