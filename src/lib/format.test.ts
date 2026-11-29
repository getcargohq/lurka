import { describe, expect, it } from 'vitest';
import { describeAge, describeReadAge, formatOrdinal } from './format';

describe('describeReadAge', () => {
  const now = new Date('2026-11-28T12:00:00.000Z').getTime();

  it('says how long ago the post was read', () => {
    expect(describeReadAge('2026-11-28T11:59:40.000Z', now)).toBe('Read just now');
    expect(describeReadAge('2026-11-25T12:00:00.000Z', now)).toBe('Read 3d ago');
  });

  it('names the date past a month', () => {
    expect(describeReadAge('2026-09-02T12:00:00.000Z', now)).toMatch(/^Read on /);
  });
});

describe('describeAge', () => {
  const now = new Date('2026-11-28T12:00:00.000Z').getTime();

  it('never says a date ago', () => {
    expect(describeAge('2026-11-25T12:00:00.000Z', now)).toBe('3d ago');
    expect(describeAge('2026-10-13T12:00:00.000Z', now)).not.toMatch(/ago$/);
  });
});

describe('formatOrdinal', () => {
  it('names a place in line as people say it', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(formatOrdinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '103rd',
      '111th'
    ]);
  });
});
