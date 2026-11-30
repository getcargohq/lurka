import { describe, expect, it } from 'vitest';
import { describeAge, describeCheckedAge, formatOrdinal } from './format';

describe('describeCheckedAge', () => {
  const now = new Date('2026-11-28T12:00:00.000Z').getTime();

  it('says how long ago the post was checked, in words', () => {
    expect(describeCheckedAge('2026-11-28T11:59:40.000Z', now)).toBe('Checked just now');
    expect(describeCheckedAge('2026-11-28T11:43:00.000Z', now)).toBe('Checked 17 min ago');
    expect(describeCheckedAge('2026-11-28T10:00:00.000Z', now)).toBe('Checked 2 h ago');
    expect(describeCheckedAge('2026-11-27T12:00:00.000Z', now)).toBe('Checked 1 day ago');
    expect(describeCheckedAge('2026-11-25T12:00:00.000Z', now)).toBe('Checked 3 days ago');
  });

  it('names the date past a month', () => {
    expect(describeCheckedAge('2026-09-02T12:00:00.000Z', now)).toBe('Checked Sep 2');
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
