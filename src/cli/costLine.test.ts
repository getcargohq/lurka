import { describe, expect, it } from 'vitest';
import type { PostPreview } from '../types';
import { buildCostLine, buildEmailCostLine, formatCreditEstimate } from './costLine';

function buildPreview(engagedCount: number, sortedCount: number): PostPreview {
  return {
    post: {
      postID: '100',
      text: 'We launched',
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 0,
      repostCount: 0,
      quoteCount: 0,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: ''
    },
    engagedCount,
    sortedCount
  };
}

describe('buildCostLine', () => {
  it('prices sorting everyone at the measured cost per person', () => {
    expect(buildCostLine(buildPreview(74, 74), 0)).toBe(
      '74 people engaged. Sorting them costs about 1.6 to 3.7 credits. Run with --yes to go on.'
    );
  });

  it('says when only the most engaged are sorted, priced for those', () => {
    expect(buildCostLine(buildPreview(2400, 2000), 0)).toBe(
      '2,400 people engaged. Sorting the 2,000 most engaged costs about 44 to 100 credits. Run with --yes to go on.'
    );
  });

  it('adds the email lookups to the line when asked for', () => {
    expect(buildCostLine(buildPreview(10, 10), 5)).toContain(
      'Looking up work emails for the 5 warmest buyers adds about 1 to 4 credits each.'
    );
  });

  it('does not ask to go on when nobody engaged', () => {
    expect(buildCostLine(buildPreview(0, 0), 0)).toBe('0 people engaged. There is nobody to sort.');
  });

  it('prices emails alone when the sorted answer was kept', () => {
    expect(buildEmailCostLine(1, '2026-11-28T10:00:00.000Z')).toBe(
      'Using the answer sorted at 2026-11-28T10:00:00.000Z. Looking up work emails for the 1 warmest buyer adds about 1 to 4 credits each. Run with --yes to go on.'
    );
  });
});

describe('formatCreditEstimate', () => {
  it('keeps one decimal under 10 credits and rounds above', () => {
    expect(formatCreditEstimate(0.022)).toBe('under 0.1');
    expect(formatCreditEstimate(2.662)).toBe('2.7');
    expect(formatCreditEstimate(10.74)).toBe('11');
  });
});
