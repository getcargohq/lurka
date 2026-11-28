import { describe, expect, it } from 'vitest';
import { parsePostID } from './postURL';

describe('reading a post id from what was pasted', () => {
  it('reads X and Twitter links, with or without the scheme, and bare ids', () => {
    expect(parsePostID('https://x.com/acme/status/2123850834622742627')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID('twitter.com/acme/status/2123850834622742627?s=20')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID('https://x.com/i/web/status/2123850834622742627')).toBe(
      '2123850834622742627'
    );
    expect(parsePostID(' 2123850834622742627 ')).toBe('2123850834622742627');
  });

  it('refuses anything that is not a post', () => {
    expect(parsePostID('https://x.com/acme')).toBeNull();
    expect(parsePostID('https://evil.example/acme/status/2123850834622742627')).toBeNull();
    expect(parsePostID('hello')).toBeNull();
  });
});
