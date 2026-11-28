import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ handleRequest: vi.fn(), refreshSession: vi.fn() }));

vi.mock('@/server/cargo/auth', () => ({ getCargoAuth: () => auth }));
vi.mock('@/server/mode', () => ({ isDemo: () => false }));

const { proxy } = await import('./proxy');

const session = { user: { uuid: 'u', email: 'a@b.c', firstName: null, lastName: null } };

describe('proxy', () => {
  it('signs out and forgets the workspace picked', async () => {
    auth.handleRequest.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location: 'https://signals.test/',
          'set-cookie': 'auth_session=; Path=/; Max-Age=0'
        }
      })
    );

    const response = await proxy(new NextRequest('https://signals.test/auth/logout'));

    expect(response.headers.getSetCookie()).toEqual([
      'auth_session=; Path=/; Max-Age=0',
      expect.stringMatching(/^realreach-workspace=; Path=\/; Max-Age=0/)
    ]);
  });

  it('lets a signed-out request through, for the page to decide', async () => {
    auth.handleRequest.mockResolvedValue(undefined);
    auth.refreshSession.mockResolvedValue({ session: undefined, sessionCookie: undefined });

    const response = await proxy(new NextRequest('https://signals.test/app/organizations'));

    expect(response.headers.get('location')).toBeNull();
  });

  it('hands the refreshed session to the page and the browser', async () => {
    auth.handleRequest.mockResolvedValue(undefined);
    auth.refreshSession.mockResolvedValue({
      session,
      sessionCookie: { value: 'fresh', setCookie: 'auth_session=fresh; Path=/; HttpOnly' }
    });

    const response = await proxy(
      new NextRequest('https://signals.test/', { headers: { cookie: 'auth_session=stale' } })
    );

    expect(response.headers.getSetCookie()).toEqual(['auth_session=fresh; Path=/; HttpOnly']);
    expect(response.headers.get('x-middleware-request-cookie')).toContain('auth_session=fresh');
  });
});
