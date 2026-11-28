import { redirect } from 'next/navigation';
import { signInPath, todayPath } from '@/lib/routes';
import { getCargoUser } from '@/server/cargo/auth';
import { getCurrent, isWorkspaceSetUp } from '@/server/cargo/current';
import { readSettings } from '@/server/reads';
import type { Settings } from '@/types';
import { Onboarding } from './Onboarding';
import type { OnboardingStep } from './Steps';

type Opening = { step: OnboardingStep; settings: Settings | null };

const atWorkspace: Opening = { step: 'workspace', settings: null };

/**
 * Where onboarding opens: the signals to start with once Tiltly is in
 * the workspace and nothing is looked out for yet, else the workspace to pick,
 * which is also where someone comes to switch.
 */
async function chooseOpening(): Promise<Opening> {
  if ((await isWorkspaceSetUp()) === false) return atWorkspace;
  const settings = await readSettings();
  return settings.signals.length === 0 ? { step: 'signals', settings } : atWorkspace;
}

export const OnboardingPage = async () => {
  const current = await getCurrent();
  if (current.outcome === 'signedOut') redirect(signInPath);
  const [user, opening] = await Promise.all([getCargoUser(), chooseOpening()]);
  // Demo data has no workspace to switch to.
  if (current.outcome === 'demo' && opening.step === 'workspace') redirect(todayPath);
  return (
    <Onboarding
      firstName={user !== undefined ? user.firstName : ''}
      initialStep={opening.step}
      initialSettings={opening.settings}
      isDemo={current.outcome === 'demo'}
    />
  );
};
