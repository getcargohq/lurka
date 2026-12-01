import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

const AUTH = vi.hoisted(() => ({ handleRequest: vi.fn(), refreshSession: vi.fn() }));

vi.mock('@/server/cargo/auth', () => ({ getCargoAuth: () => AUTH }));
vi.mock('@/server/fixturesMode', () => ({ isTestFixtures: () => false }));

const { proxy } = await import('./proxy');

const SESSION = { user: { uuid: 'u', email: 'a@b.c', firstName: null, lastName: null } };

describe('proxy', () => {
  it('signs out and forgets the workspace picked', async () => {
    AUTH.handleRequest.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location: 'https://lurka.test/',
          'set-cookie': 'auth_session=; Path=/; Max-Age=0'
        }
      })
    );

    const response = await proxy(new NextRequest('https://lurka.test/auth/logout'));

    expect(response.headers.getSetCookie()).toEqual([
      'auth_session=; Path=/; Max-Age=0',
      expect.stringMatching(/^lurka-workspace=; Path=\/; Max-Age=0/)
    ]);
  });

  it('lets a signed-out request through, for the page to decide', async () => {
    AUTH.handleRequest.mockResolvedValue(undefined);
    AUTH.refreshSession.mockResolvedValue({ session: undefined, sessionCookie: undefined });

    const response = await proxy(new NextRequest('https://lurka.test/app/people'));

    expect(response.headers.get('location')).toBeNull();
  });

  it('hands the refreshed session to the page and the browser', async () => {
    AUTH.handleRequest.mockResolvedValue(undefined);
    AUTH.refreshSession.mockResolvedValue({
      session: SESSION,
      sessionCookie: { value: 'fresh', setCookie: 'auth_session=fresh; Path=/; HttpOnly' }
    });

    const response = await proxy(
      new NextRequest('https://lurka.test/', { headers: { cookie: 'auth_session=stale' } })
    );

    expect(response.headers.getSetCookie()).toEqual(['auth_session=fresh; Path=/; HttpOnly']);
    expect(response.headers.get('x-middleware-request-cookie')).toContain('auth_session=fresh');
  });

  it('passes the path asked for on to the page, for sign-in to come back to', async () => {
    AUTH.handleRequest.mockResolvedValue(undefined);
    AUTH.refreshSession.mockResolvedValue({ session: undefined, sessionCookie: undefined });

    const response = await proxy(new NextRequest('https://lurka.test/app/people?view=company'));

    expect(response.headers.get('x-middleware-request-x-lurka-path')).toBe(
      '/app/people?view=company'
    );
  });
});
