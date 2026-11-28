import { describe, expect, it } from 'vitest';
import { describeProgress, measureProgress } from './progress';

describe('the live progress line', () => {
  it('says where the read is', () => {
    expect(describeProgress(null)).toBe('Reading the post…');
    expect(describeProgress({ stage: 'judging', peopleCount: 121, judgedCount: 40 })).toBe(
      'Judged 40 of 121 people…'
    );
    expect(measureProgress({ stage: 'judging', peopleCount: 100, judgedCount: 100 })).toBeCloseTo(
      0.9
    );
  });
});
