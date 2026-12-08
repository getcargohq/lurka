import { describe, expect, it } from 'vitest';
import { checkIsFromProductHunt } from './arrival';

describe('telling a Product Hunt visitor apart', () => {
  it('reads the ref Product Hunt adds to its links', () => {
    expect(checkIsFromProductHunt('?ref=producthunt', '')).toBe(true);
    expect(checkIsFromProductHunt('?utm_source=x&ref=producthunt', '')).toBe(true);
    expect(checkIsFromProductHunt('?ref=hackernews', '')).toBe(false);
  });

  it('reads the referrer when the link carries no ref', () => {
    expect(checkIsFromProductHunt('', 'https://www.producthunt.com/posts/lurka')).toBe(true);
    expect(checkIsFromProductHunt('', 'https://producthunt.com/')).toBe(true);
    expect(checkIsFromProductHunt('', 'https://notproducthunt.com/')).toBe(false);
    expect(checkIsFromProductHunt('', 'https://news.ycombinator.com/')).toBe(false);
  });

  it('shows nothing to a visitor who came straight in', () => {
    expect(checkIsFromProductHunt('', '')).toBe(false);
    expect(checkIsFromProductHunt('', 'not a url')).toBe(false);
  });
});
