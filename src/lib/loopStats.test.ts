import { describe, expect, it } from 'vitest';
import { formatRate, getLastDays } from './loopStats';

describe('getLastDays', () => {
  it('lists UTC days newest first', () => {
    expect(getLastDays(Date.parse('2026-12-03T10:00:00Z'), 3)).toEqual([
      '2026-12-03',
      '2026-12-02',
      '2026-12-01'
    ]);
  });
});

describe('formatRate', () => {
  it('rounds to a whole percentage', () => {
    expect(formatRate(1, 3)).toBe('33%');
  });

  it('shows a dash when nothing happened', () => {
    expect(formatRate(0, 0)).toBe('–');
  });
});
