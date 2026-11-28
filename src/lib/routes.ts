export const homePath = '/';

export const onboardingPath = '/app/onboarding';

export const leaderboardPath = '/leaderboard';

/** Only paths of this app are returned to: never another site. */
export function readReturnPath(value: string | null | undefined): string {
  if (value === null || value === undefined) return homePath;
  return /^\/(?!\/)[\w\-/.?=&%]*$/.test(value) === true ? value : homePath;
}

/** Mounted by the proxy, so not a route Next.js knows. Cargo checks where it returns to. */
export function buildSignInPath(returnTo: string): string {
  return `/auth/login?returnTo=${encodeURIComponent(readReturnPath(returnTo))}`;
}

export const signInPath = buildSignInPath(homePath);

export function buildOnboardingPath(returnTo: string): string {
  return `${onboardingPath}?returnTo=${encodeURIComponent(readReturnPath(returnTo))}`;
}

export function buildResultPath(postID: string): string {
  return `/p/${encodeURIComponent(postID)}`;
}

/** Where a sign-in link goes: on demo data nobody signs in, so a cookie stands in for it. */
export function chooseSignInPath(isDemo: boolean, returnTo: string): string {
  if (isDemo === false) return buildSignInPath(returnTo);
  return `/demo/sign-in?returnTo=${encodeURIComponent(readReturnPath(returnTo))}`;
}

export function chooseSignOutPath(isDemo: boolean): string {
  return isDemo === true ? '/demo/sign-out' : '/auth/logout';
}
