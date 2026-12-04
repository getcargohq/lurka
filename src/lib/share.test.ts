import { describe, expect, it } from 'vitest';
import type { PostSummary } from '../types';
import { buildShareText } from './share';

function getSummary(viewCount: number, postID = '1000', authorName = 'Acme'): PostSummary {
  return {
    post: {
      postID,
      authorHandle: postID === '1000' ? 'acme' : 'li-jane-example',
      authorName,
      viewCount
    },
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

  it('names a LinkedIn author, who has no X handle to tag', () => {
    expect(buildShareText(getSummary(0, 'li-7531920733443121152', 'Jane Example'))).toMatch(
      /^2,300 people engaged with Jane Example’s post\. 41 could buy\./
    );
  });
});
