import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../types';
import { buildShareDescription, buildShareText } from './share';

function getSummary(viewCount: number): PostSummary {
  return {
    post: { authorHandle: 'acme', viewCount },
    counts: { engaged: 2300 },
    breakdown: { couldBuy: 41 }
  } as unknown as PostSummary;
}

describe('buildShareText', () => {
  it('tags the author of the post with the views and the buyers', () => {
    expect(buildShareText(getSummary(277_000))).toMatch(
      /^277,000 views on @acme’s post\. 41 could buy\./
    );
  });

  it('falls back to the people who engaged when X shows no views', () => {
    expect(buildShareText(getSummary(0))).toMatch(
      /^2,300 people engaged with @acme’s post\. 41 could buy\./
    );
  });
});

describe('buildShareDescription', () => {
  it('says whose post, how far it reached and what the read found', () => {
    expect(buildShareDescription(getSummary(1527))).toBe(
      '@acme’s post on X drew 1,527 views and 2,300 people who engaged. Lurka read each one: 41 could buy.'
    );
  });

  it('leaves out the views when X shows none', () => {
    expect(buildShareDescription(getSummary(0))).toBe(
      '2,300 people engaged with @acme’s post on X. Lurka read each one: 41 could buy.'
    );
  });
});
