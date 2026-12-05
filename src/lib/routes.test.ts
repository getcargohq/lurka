import { describe, expect, it } from 'vitest';
import {
  buildAuthorPath,
  buildPeoplePath,
  buildSignInPath,
  getAppReturnPath,
  getReturnPath
} from './routes';

describe('where sign-in returns to', () => {
  it('returns to a path of this app, and to home for anything else', () => {
    expect(getReturnPath('/p/2123850834622742627')).toBe('/p/2123850834622742627');
    expect(getReturnPath('https://evil.example/')).toBe('/');
    expect(getReturnPath('//evil.example/')).toBe('/');
    expect(getReturnPath(null)).toBe('/');
    expect(buildSignInPath('/p/1')).toBe('/auth/login?returnTo=%2Fp%2F1');
  });
});

describe('buildPeoplePath with a post', () => {
  it('keeps the post in the address', () => {
    expect(buildPeoplePath('said', '', null, '123')).toBe('/app/people?view=said&post=123');
    expect(buildPeoplePath('warmest', '', null, null)).toBe('/app/people');
  });
});

describe('where onboarding returns to', () => {
  it('returns to the app page it came from', () => {
    expect(getAppReturnPath('/app/posts/123')).toBe('/app/posts/123');
    expect(getAppReturnPath('/app/settings')).toBe('/app/settings');
  });

  it('returns to the posts for no path, the public site, onboarding itself or another site', () => {
    expect(getAppReturnPath(undefined)).toBe('/app/posts');
    expect(getAppReturnPath('/')).toBe('/app/posts');
    expect(getAppReturnPath('/leaderboard')).toBe('/app/posts');
    expect(getAppReturnPath('/app/onboarding?returnTo=%2F')).toBe('/app/posts');
    expect(getAppReturnPath('//evil.example')).toBe('/app/posts');
  });
});

describe('an author page address', () => {
  it('carries the network and the handle LinkedIn or X knows', () => {
    expect(buildAuthorPath('acme_labs')).toBe('/by/x/acme_labs');
    expect(buildAuthorPath('li-jane-example')).toBe('/by/li/jane-example');
  });
});
