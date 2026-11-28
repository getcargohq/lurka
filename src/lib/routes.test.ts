import { describe, expect, it } from 'vitest';
import { buildSignInPath, getReturnPath } from './routes';

describe('where sign-in returns to', () => {
  it('returns to a path of this app, and to home for anything else', () => {
    expect(getReturnPath('/p/2123850834622742627')).toBe('/p/2123850834622742627');
    expect(getReturnPath('https://evil.example/')).toBe('/');
    expect(getReturnPath('//evil.example/')).toBe('/');
    expect(getReturnPath(null)).toBe('/');
    expect(buildSignInPath('/p/1')).toBe('/auth/login?returnTo=%2Fp%2F1');
  });
});
