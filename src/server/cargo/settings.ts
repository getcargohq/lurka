const defaultApiURL = 'https://api.getcargo.io';

/** `AUTH_SESSION_SECRET`: seals the session cookie and signs the recent-writes cookies. Blank is unset. */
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
