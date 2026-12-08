import type { PeopleView } from '../types';
import { getLinkedInID } from './platform';
import { getResultID, getResultNetwork } from './postURL';
import { normalizeHandle } from './records';

export const HOME_PATH = '/';

const ONBOARDING_PATH = '/app/onboarding';

export const LEADERBOARD_PATH = '/leaderboard';

export const APP_POSTS_PATH = '/app/posts';

export const APP_PEOPLE_PATH = '/app/people';

export const APP_SETTINGS_PATH = '/app/settings';

/** Only paths of this app are returned to: never another site. */
export function getReturnPath(value: string | null | undefined): string {
  if (value === null || value === undefined) return HOME_PATH;
  return /^\/(?!\/)[\w\-/.?=&%]*$/.test(value) === true ? value : HOME_PATH;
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
  const isOnboarding = path === ONBOARDING_PATH || path.startsWith(`${ONBOARDING_PATH}?`) === true;
  return isAppPage === true && isOnboarding === false ? path : APP_POSTS_PATH;
}

export function buildOnboardingPath(returnTo: string): string {
  return `${ONBOARDING_PATH}?returnTo=${encodeURIComponent(getReturnPath(returnTo))}`;
}

/** `/p/x/<id>` or `/p/li/<id>`: the old `/p/<id>` addresses redirect to the X one. */
export function buildResultPath(postID: string): string {
  return `/p/${getResultNetwork(postID)}/${encodeURIComponent(getResultID(postID))}`;
}

/**
 * `/by/x/<handle>` or `/by/li/<profile>`: every post by one author checked on Lurka, in lower
 * case, so one author has one address whatever case a post gave their handle in.
 */
export function buildAuthorPath(handle: string): string {
  const key = normalizeHandle(handle);
  return `/by/${getResultNetwork(key)}/${encodeURIComponent(getLinkedInID(key))}`;
}

export function buildGuidePath(slug: string): string {
  return `/guides/${encodeURIComponent(slug)}`;
}

export function buildAppPostPath(postID: string): string {
  return `${APP_POSTS_PATH}/${encodeURIComponent(postID)}`;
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
  return search !== '' ? `${APP_PEOPLE_PATH}?${search}` : APP_PEOPLE_PATH;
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

/** Lurka's source, open under the MIT license. */
export const LURKA_REPO_URL = 'https://github.com/getcargohq/lurka';
export const LURKA_REPO_API_URL = 'https://api.github.com/repos/getcargohq/lurka';

/** Lurka's launch page on Product Hunt. */
export const PRODUCT_HUNT_URL = 'https://www.producthunt.com/posts/lurka';

/** Cargo's own site, where "Powered by Cargo" and the footer point. */
export const CARGO_SITE_URL = 'https://getcargo.ai';

/** Lurka is a Cargo product: Cargo's privacy policy and terms are Lurka's. */
export const CARGO_PRIVACY_URL = 'https://www.getcargo.ai/privacy';
export const CARGO_TERMS_URL = 'https://www.getcargo.ai/terms';
