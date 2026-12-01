import { redirect } from 'next/navigation';
import { buildSignInPath, getAppReturnPath, HOME_PATH } from '@/lib/routes';
import { OnboardingScreen } from '@/product/Onboarding';
import { getCargoUser } from '@/server/cargo/auth';
import { getCurrent } from '@/server/cargo/current';

// Setting up a workspace deploys its one model, which can take a minute.
export const maxDuration = 300;

/** Picking the workspace the buyers list runs in, for a first visit or a switch. */
export default async function OnboardingRoute({ searchParams }: PageProps<'/app/onboarding'>) {
  const { returnTo } = await searchParams;
  const returnPath = getAppReturnPath(
    returnTo !== undefined && Array.isArray(returnTo) === false ? returnTo : undefined
  );
  const current = await getCurrent();
  if (current.outcome === 'fixtures') redirect(HOME_PATH);
  const signInHref = buildSignInPath(`/app/onboarding?returnTo=${encodeURIComponent(returnPath)}`);
  if (current.outcome === 'signedOut') redirect(signInHref);
  const user = await getCargoUser();
  return (
    <OnboardingScreen
      firstName={user !== undefined ? user.firstName : ''}
      returnTo={returnPath}
      signInHref={signInHref}
    />
  );
}
