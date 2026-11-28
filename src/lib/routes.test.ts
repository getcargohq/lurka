import { describe, expect, it } from 'vitest';
import { buildSignInPath, readReturnPath } from './routes';

describe('where sign-in returns to', () => {
  it('returns to a path of this app, and to home for anything else', () => {
    expect(readReturnPath('/p/2123850834622742627')).toBe('/p/2123850834622742627');
    expect(readReturnPath('https://evil.example/')).toBe('/');
    expect(readReturnPath('//evil.example/')).toBe('/');
    expect(readReturnPath(null)).toBe('/');
    expect(buildSignInPath('/p/1')).toBe('/auth/login?returnTo=%2Fp%2F1');
  });
});
