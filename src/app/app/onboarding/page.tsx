import { Suspense } from 'react';
import { OnboardingPage } from '@/product/Onboarding';

// Setting up a workspace creates a dozen models and two tools, one API call at a time.
export const maxDuration = 300;

/** Picking the workspace Tiltly works in, for a first visit or a switch. */
export default function OnboardingRoute() {
  return (
    <Suspense fallback={null}>
      <OnboardingPage />
    </Suspense>
  );
}
