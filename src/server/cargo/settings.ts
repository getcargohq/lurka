import { PUBLIC_CONFIG } from '../../lib/lurkaConfig';

const DEFAULT_API_URL = 'https://api.getcargo.io';

/** `AUTH_SESSION_SECRET`: seals the session cookie. */
export function getSessionSecret(): string | undefined {
  return getOptional('AUTH_SESSION_SECRET');
}

/** Where the app is served (`APP_BASE_URL`). Cargo fetches its client metadata from there. */
export function getAppURL(): string | undefined {
  return getOptional('APP_BASE_URL');
}

/**
 * Where sign-in starts and comes back to: a Vercel preview's own branch address, else
 * `APP_BASE_URL`. Cargo cannot read a preview behind Vercel's login, so a preview signs in
 * through `APP_BASE_URL` (the redirect proxy) and comes back here.
 */
export function getSignInURL(): string | undefined {
  const branchURL = getOptional('VERCEL_BRANCH_URL');
  if (getOptional('VERCEL_ENV') === 'preview' && branchURL !== undefined) {
    return `https://${branchURL}`;
  }
  return getAppURL();
}

/**
 * `AUTH_REDIRECT_PROXY_SECRET`: signs the sign-ins production sends back to previews. The same
 * value on Production and Preview, unset anywhere else.
 */
export function getRedirectProxySecret(): string | undefined {
  return getOptional('AUTH_REDIRECT_PROXY_SECRET');
}

/** Cargo's API: `CARGO_API_URL`, else production. */
export function getCargoApiURL(): string {
  const url = getOptional('CARGO_API_URL');
  return (url !== undefined ? url : DEFAULT_API_URL).replace(/\/+$/, '');
}

/** Cargo's OAuth server: `CARGO_AUTH_ISSUER`, else undefined for the package's production default. */
export function getCargoAuthIssuer(): string | undefined {
  return getOptional('CARGO_AUTH_ISSUER');
}

/**
 * `CARGO_API_TOKEN`: the one shared credential, for the hosted workspace that reads posts for
 * public answers. Never used for anyone signed in, and never to show a name, except by local
 * sign-in in development (localSignIn.ts).
 */
export function getHostedToken(): string | undefined {
  return getOptional('CARGO_API_TOKEN');
}

/** `CARGO_WORKSPACE_UUID`: the hosted workspace, when the token reaches more than one. */
export function getHostedWorkspaceUuid(): string | undefined {
  return getOptional('CARGO_WORKSPACE_UUID');
}

/**
 * `PUBLIC_DAILY_READ_BUDGET`, or its older name `PUBLIC_DAILY_POST_CAP`: new posts the hosted
 * workspace starts reading per UTC day.
 */
export function getDailyReadBudget(): number {
  return getCount(
    'PUBLIC_DAILY_READ_BUDGET',
    getCount('PUBLIC_DAILY_POST_CAP', PUBLIC_CONFIG.dailyReadBudget)
  );
}

/** `PUBLIC_CONCURRENT_READS`: public reads the hosted workspace runs at once, at least one. */
export function getConcurrentReads(): number {
  return Math.max(1, getCount('PUBLIC_CONCURRENT_READS', PUBLIC_CONFIG.concurrentReads));
}

/** `PUBLIC_VISITOR_DAILY_CAP`: new posts one visitor can have read per UTC day. */
export function getVisitorDailyCap(): number {
  return getCount('PUBLIC_VISITOR_DAILY_CAP', PUBLIC_CONFIG.visitorDailyCap);
}

/** An environment variable, with blank read as unset. */
function getOptional(name: string): string | undefined {
  const value = process.env[name];
  return value !== undefined && value.length > 0 ? value : undefined;
}

function getCount(name: string, fallback: number): number {
  const value = getOptional(name);
  return value !== undefined && /^\d+$/.test(value) === true ? Number(value) : fallback;
}
