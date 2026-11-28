import { describe, expect, it } from 'vitest';
import { describeRequestError } from './errors';
import {
  countCharactersLeft,
  countLabel,
  describeCharactersLeft,
  describeOrganizationFacts,
  describeQuietOrganizations,
  formatRelativeDay,
  greetByHour
} from './format';

const daysAgo = (dayCount: number) => new Date(Date.now() - dayCount * 86_400_000).toISOString();

describe('formatRelativeDay', () => {
  it('shows a missing date as unknown instead of last month', () => {
    expect(formatRelativeDay(new Date(0).toISOString())).toBe('—');
    expect(formatRelativeDay('')).toBe('—');
  });

  it('counts months and years for older dates', () => {
    expect(formatRelativeDay(daysAgo(40))).toBe('Last month');
    expect(formatRelativeDay(daysAgo(100))).toBe('3 months ago');
    expect(formatRelativeDay(daysAgo(400))).toBe('Over a year ago');
  });
});

describe('copy helpers', () => {
  it('uses the singular for one', () => {
    expect(countLabel(1, 'person', 'people')).toBe('1 person');
    expect(countLabel(2, 'person', 'people')).toBe('2 people');
  });

  it('greets by the time of day', () => {
    expect(greetByHour(8)).toBe('Good morning');
    expect(greetByHour(14)).toBe('Good afternoon');
    expect(greetByHour(21)).toBe('Good evening');
  });

  it('does not say "other" when nothing is shown', () => {
    expect(describeQuietOrganizations(0, 44)).toBe('All 44 companies were quiet');
    expect(describeQuietOrganizations(0, 1)).toBe('Your one company was quiet');
    expect(describeQuietOrganizations(3, 1)).toBe('1 other company was quiet');
  });

  it('leaves unknown facts out instead of showing 0 or blanks', () => {
    expect(
      describeOrganizationFacts({ industry: '', employeeCount: 0, location: '', domain: 'a.com' })
    ).toBe('a.com');
    expect(
      describeOrganizationFacts({
        industry: 'Software',
        employeeCount: 1,
        location: 'Paris',
        domain: 'a.com'
      })
    ).toBe('Software · 1 person · Paris · a.com');
  });
});

describe('describeRequestError', () => {
  it('tells the rep to check their connection when a save fails offline (wave 3 live test)', () => {
    expect(describeRequestError(new TypeError('Failed to fetch'), false)).toBe(
      'We could not reach the app. Check your connection and try again.'
    );
  });

  it('treats a dropped request as a connection problem even while the browser says online', () => {
    expect(describeRequestError(new TypeError('Failed to fetch'), true)).toBe(
      'We could not reach the app. Check your connection and try again.'
    );
    expect(describeRequestError(new TypeError('Load failed'), true)).toBe(
      'We could not reach the app. Check your connection and try again.'
    );
  });

  it('keeps the message a failed save returned', () => {
    expect(describeRequestError(new Error('We could not find that company.'), true)).toBe(
      'We could not find that company.'
    );
  });
});

describe('describeCharactersLeft', () => {
  it('counts what is left of the limit, ignoring outer spaces', () => {
    expect(countCharactersLeft('  scheduling tool  ', 500)).toBe(485);
    expect(describeCharactersLeft(485)).toBe('485 characters left');
    expect(describeCharactersLeft(1)).toBe('1 character left');
  });

  it('says how far over the limit the text is', () => {
    const charactersLeft = countCharactersLeft('a'.repeat(503), 500);
    expect(charactersLeft).toBe(-3);
    expect(describeCharactersLeft(charactersLeft)).toBe('3 characters over the limit');
  });
});
