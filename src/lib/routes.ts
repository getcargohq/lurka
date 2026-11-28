export const homePath = '/';

export const onboardingPath = '/app/onboarding';

export const leaderboardPath = '/leaderboard';

export const appPostsPath = '/app/posts';

export const appPeoplePath = '/app/people';

export const appSettingsPath = '/app/settings';

/** Only paths of this app are returned to: never another site. */
export function getReturnPath(value: string | null | undefined): string {
  if (value === null || value === undefined) return homePath;
  return /^\/(?!\/)[\w\-/.?=&%]*$/.test(value) === true ? value : homePath;
}

/** Mounted by the proxy, so not a route Next.js knows. Cargo checks where it returns to. */
export function buildSignInPath(returnTo: string): string {
  return `/auth/login?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

export function buildOnboardingPath(returnTo: string): string {
  return `${onboardingPath}?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

/** A public answer. On demo data `reading` replays the read from when the link was pasted. */
export function buildResultPath(postID: string, demoStartedAt: number | null = null): string {
  const path = `/p/${encodeURIComponent(postID)}`;
  return demoStartedAt !== null ? `${path}?reading=${demoStartedAt}` : path;
}

export function buildAppPostPath(postID: string): string {
  return `${appPostsPath}/${encodeURIComponent(postID)}`;
}

/** The People page, with a tab, a search, a post, and a person's panel open. */
export function buildPeoplePath(
  view: string,
  query: string,
  handle: string | null,
  postID: string | null = null
): string {
  const params = new URLSearchParams();
  if (view !== 'warmest') params.set('view', view);
  if (postID !== null) params.set('post', postID);
  if (query !== '') params.set('q', query);
  if (handle !== null) params.set('person', handle);
  const search = params.toString();
  return search !== '' ? `${appPeoplePath}?${search}` : appPeoplePath;
}

/** Where a sign-in link goes: on demo data nobody signs in, so a cookie stands in for it. */
export function chooseSignInPath(isDemo: boolean, returnTo: string): string {
  if (isDemo === false) return buildSignInPath(returnTo);
  return `/demo/sign-in?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

export function chooseSignOutPath(isDemo: boolean): string {
  return isDemo === true ? '/demo/sign-out' : '/auth/logout';
}

export type PeopleView = 'warmest' | 'said' | 'company';

/** The People tab in an address, Warmest for anything else. */
export function parsePeopleView(value: string): PeopleView {
  if (value === 'said' || value === 'company') return value;
  return 'warmest';
}
