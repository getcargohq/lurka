import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAt } from '../../lib/testFixtures';
import { getLocalSignInToken, handleLocalSignIn, hasLocalSession } from './localSignIn';

function setEnvironment(values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
}

function getResponse(response: Response | undefined): Response {
  if (response === undefined) throw new Error('Expected a response');
  return response;
}

/** The cookie value a sign-in sets, read back from its response. */
function getSessionValue(): string {
  const response = handleLocalSignIn(new NextRequest('http://localhost:3100/auth/login'));
  if (response === undefined) throw new Error('Expected a response');
  const cookie = getAt(response.headers.getSetCookie(), 0);
  return cookie.slice(cookie.indexOf('=') + 1, cookie.indexOf(';'));
}

const LOCAL_ENVIRONMENT = {
  AUTH_SESSION_SECRET: 'a'.repeat(64),
  LURKA_LOCAL_SIGN_IN: 'true',
  NODE_ENV: 'development',
  APP_BASE_URL: 'http://localhost:3100',
  CARGO_API_TOKEN: 'token'
};

describe('local sign-in', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('acts with the API token when asked for, in development, on localhost', () => {
    setEnvironment(LOCAL_ENVIRONMENT);
    expect(getLocalSignInToken()).toBe('token');
  });

  it('stays off unless asked for', () => {
    setEnvironment({ ...LOCAL_ENVIRONMENT, LURKA_LOCAL_SIGN_IN: 'false' });
    expect(getLocalSignInToken()).toBeUndefined();
  });

  it('stays off in a production build', () => {
    setEnvironment({ ...LOCAL_ENVIRONMENT, NODE_ENV: 'production' });
    expect(getLocalSignInToken()).toBeUndefined();
  });

  it('stays off when the app is served anywhere but this machine', () => {
    setEnvironment({ ...LOCAL_ENVIRONMENT, APP_BASE_URL: 'https://lurka.example.com' });
    expect(getLocalSignInToken()).toBeUndefined();
  });

  it('counts a session only on a request made to this machine', () => {
    setEnvironment(LOCAL_ENVIRONMENT);
    const value = getSessionValue();
    expect(hasLocalSession(value, new Headers({ host: 'localhost:3100' }))).toBe(true);
    expect(hasLocalSession(value, new Headers({ host: 'lurka.example.com' }))).toBe(false);
    expect(
      hasLocalSession(
        value,
        new Headers({ host: 'localhost:3100', 'x-forwarded-host': 'a.example' })
      )
    ).toBe(false);
    expect(hasLocalSession(undefined, new Headers({ host: 'localhost:3100' }))).toBe(false);
  });

  it('refuses a session cookie anyone could guess', () => {
    setEnvironment(LOCAL_ENVIRONMENT);
    expect(hasLocalSession('1', new Headers({ host: 'localhost:3100' }))).toBe(false);
  });

  it('stays off without a session secret to key the cookie', () => {
    setEnvironment({ ...LOCAL_ENVIRONMENT, AUTH_SESSION_SECRET: '' });
    expect(getLocalSignInToken()).toBeUndefined();
  });

  it('signs in with a cookie and returns only to a path of this app', () => {
    const response = getResponse(
      handleLocalSignIn(
        new NextRequest('http://localhost:3100/auth/login?returnTo=https://evil.example.com')
      )
    );
    expect(response.headers.get('location')).toBe('http://localhost:3100/');
    expect(response.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^lurka-local-session=[0-9a-f]{64};/)
    ]);
  });

  it('signs out and forgets the workspace picked', () => {
    const response = getResponse(
      handleLocalSignIn(new NextRequest('http://localhost:3100/auth/logout'))
    );
    expect(response.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^lurka-local-session=; .*Max-Age=0/),
      expect.stringMatching(/^lurka-workspace=; .*Max-Age=0/)
    ]);
  });

  it('refuses sign-in through a tunnel that forwards a foreign host', () => {
    const request = new NextRequest('http://localhost:3100/auth/login', {
      headers: { host: 'abc.trycloudflare.com' }
    });
    expect(getResponse(handleLocalSignIn(request)).status).toBe(404);
  });

  it('answers 404 for the routes only Cargo calls', () => {
    const response = getResponse(
      handleLocalSignIn(new NextRequest('http://localhost:3100/auth/client.json'))
    );
    expect(response.status).toBe(404);
  });
});
