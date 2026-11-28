import { describe, expect, it } from 'vitest';
import { buildPeoplePath, buildSignInPath, getReturnPath } from './routes';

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
