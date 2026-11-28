const defaultApiURL = 'https://api.getcargo.io';

/** `AUTH_SESSION_SECRET`: seals the session cookie. Blank is unset. */
export function readSessionSecret(): string | undefined {
  const secret = process.env.AUTH_SESSION_SECRET;
  return secret !== undefined && secret.length > 0 ? secret : undefined;
}

/** Where the app is served (`APP_BASE_URL`). Cargo fetches its client metadata from there. */
export function readAppURL(): string | undefined {
  const url = process.env.APP_BASE_URL;
  return url !== undefined && url.length > 0 ? url : undefined;
}

/** Cargo's API: `CARGO_API_URL`, else production. */
export function readCargoApiURL(): string {
  const url = process.env.CARGO_API_URL;
  return (url !== undefined && url.length > 0 ? url : defaultApiURL).replace(/\/+$/, '');
}

/** Cargo's OAuth server: `CARGO_AUTH_ISSUER`, else undefined for the package's production default. */
export function readCargoAuthIssuer(): string | undefined {
  const url = process.env.CARGO_AUTH_ISSUER;
  return url !== undefined && url.length > 0 ? url : undefined;
}

function readOptional(name: string): string | undefined {
  const value = process.env[name];
  return value !== undefined && value.length > 0 ? value : undefined;
}

/**
 * `CARGO_API_TOKEN`: the one shared credential, for the hosted workspace that reads posts for
 * public result pages. Never used for anyone signed in.
 */
export function readHostedToken(): string | undefined {
  return readOptional('CARGO_API_TOKEN');
}

/** `CARGO_WORKSPACE_UUID`: the hosted workspace, when the token reaches more than one. */
export function readHostedWorkspaceUuid(): string | undefined {
  return readOptional('CARGO_WORKSPACE_UUID');
}

const defaultPublicDailyCap = 50;

/** `PUBLIC_DAILY_POST_CAP`: new posts the hosted workspace reads per UTC day. Default 50. */
export function readPublicDailyCap(): number {
  const value = readOptional('PUBLIC_DAILY_POST_CAP');
  if (value === undefined || /^\d+$/.test(value) === false) return defaultPublicDailyCap;
  return Number(value);
}
