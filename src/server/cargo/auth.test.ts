import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({}) }));

/** `getCargoAuth` builds once per module, so each case loads it afresh. */
async function loadCargoAuth() {
  vi.resetModules();
  const { getCargoAuth } = await import('./auth');
  const auth = getCargoAuth();
  if (auth === undefined) throw new Error('Sign-in is not configured.');
  return auth;
}

describe('sign-in on a Vercel preview', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_SESSION_SECRET', 'a-test-session-secret-of-32-chars!');
    vi.stubEnv('APP_BASE_URL', 'https://lurka.example');
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_BRANCH_URL', 'lurka-git-feature-team.vercel.app');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('signs in through production when the redirect proxy secret is set', async () => {
    vi.stubEnv('AUTH_REDIRECT_PROXY_SECRET', 'x'.repeat(64));

    const auth = await loadCargoAuth();

    expect(auth.clientId).toBe('https://lurka.example/auth/client.json');
  });

  it('leaves the proxy off, and the app up, when the secret is too short', async () => {
    vi.stubEnv('AUTH_REDIRECT_PROXY_SECRET', 'short');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    const auth = await loadCargoAuth();

    expect(auth.clientId).toBe('https://lurka-git-feature-team.vercel.app/auth/client.json');
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('AUTH_REDIRECT_PROXY_SECRET'));
  });
});

describe('sign-in in production', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('signs in as itself', async () => {
    vi.stubEnv('AUTH_SESSION_SECRET', 'a-test-session-secret-of-32-chars!');
    vi.stubEnv('APP_BASE_URL', 'https://lurka.example');
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('AUTH_REDIRECT_PROXY_SECRET', 'x'.repeat(64));

    const auth = await loadCargoAuth();

    expect(auth.clientId).toBe('https://lurka.example/auth/client.json');
  });
});
