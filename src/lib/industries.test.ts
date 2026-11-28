import { describe, expect, it } from 'vitest';
import { buildIndustryOptions, formatIndustry } from './industries';

describe('formatIndustry', () => {
  it('turns a CRM industry code into words', () => {
    expect(formatIndustry('COMPUTER_SOFTWARE')).toBe('Computer software');
    expect(formatIndustry('INFORMATION_TECHNOLOGY_AND_SERVICES')).toBe(
      'Information technology and services'
    );
  });

  it('keeps an industry someone already wrote in words', () => {
    expect(formatIndustry('Software')).toBe('Software');
    expect(formatIndustry('HR software')).toBe('HR software');
  });

  it('keeps an empty industry empty', () => {
    expect(formatIndustry('')).toBe('');
  });
});

describe('buildIndustryOptions', () => {
  it('offers each industry in the data once, by name, filtering on the stored value', () => {
    expect(buildIndustryOptions(['Software', 'COMPUTER_SOFTWARE', '', 'Software', ' '])).toEqual([
      { value: 'COMPUTER_SOFTWARE', label: 'Computer software' },
      { value: 'Software', label: 'Software' }
    ]);
  });
});
