import type { PeopleView } from '../types';

export const homePath = '/';

const onboardingPath = '/app/onboarding';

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

/** Where onboarding returns to: a page of the app, never the public site or onboarding itself. */
export function getAppReturnPath(value: string | null | undefined): string {
  const path = getReturnPath(value);
  const isAppPage =
    path === '/app' || path.startsWith('/app/') === true || path.startsWith('/app?') === true;
  const isOnboarding = path === onboardingPath || path.startsWith(`${onboardingPath}?`) === true;
  return isAppPage === true && isOnboarding === false ? path : appPostsPath;
}

export function buildOnboardingPath(returnTo: string): string {
  return `${onboardingPath}?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

export function buildResultPath(postID: string): string {
  return `/p/${encodeURIComponent(postID)}`;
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

/** Where a sign-in link goes: on test fixtures nobody signs in, so a cookie stands in for it. */
export function chooseSignInPath(isFixtures: boolean, returnTo: string): string {
  if (isFixtures === false) return buildSignInPath(returnTo);
  return `/test/sign-in?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

export function chooseSignOutPath(isFixtures: boolean): string {
  return isFixtures === true ? '/test/sign-out' : '/auth/logout';
}

/** The People tab in an address, Warmest for anything else. */
export function parsePeopleView(value: string): PeopleView {
  if (value === 'said' || value === 'company') return value;
  return 'warmest';
}

/** Cargo's own site, where "Powered by Cargo" and the footer point. */
export const cargoSiteURL = 'https://getcargo.ai';

/** Cargo's documentation. */
export const cargoDocsURL = 'https://docs.getcargo.ai';

/** Lurka is a Cargo product: Cargo's privacy policy and terms are Lurka's. */
export const cargoPrivacyURL = 'https://www.getcargo.ai/privacy';
export const cargoTermsURL = 'https://www.getcargo.ai/terms';
