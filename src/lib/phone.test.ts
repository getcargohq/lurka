import { describe, expect, it } from 'vitest';
import type { Company } from '../types';
import {
  buildProfileSearch,
  checkProfileMatchesCompany,
  parseProfile,
  parseWaterfallPhone
} from './phone';

const company: Company = {
  name: 'Acme Labs',
  key: 'acmelabs',
  domain: 'acmelabs.io',
  source: 'bio'
};

describe('buildProfileSearch', () => {
  it('asks with a plain full name and the company', () => {
    expect(buildProfileSearch('Ada Sample', company)).toEqual({
      fullName: 'Ada Sample',
      companyName: 'Acme Labs'
    });
  });

  it('spends nothing without a full name or a company', () => {
    expect(buildProfileSearch('ada ⚡', company)).toBeNull();
    expect(buildProfileSearch('Ada Sample', null)).toBeNull();
  });
});

describe('checkProfileMatchesCompany', () => {
  it('accepts the same company written another way', () => {
    expect(checkProfileMatchesCompany('ACME LABS, Inc.', company)).toBe(true);
    expect(checkProfileMatchesCompany('AcmeLabs', company)).toBe(true);
  });

  it('rejects a namesake at another company', () => {
    expect(checkProfileMatchesCompany('Globex', company)).toBe(false);
    expect(checkProfileMatchesCompany('', company)).toBe(false);
  });

  it('never takes part of a name for the whole', () => {
    const metabase = {
      name: 'Metabase',
      key: 'metabase',
      domain: 'metabase.com',
      source: 'bio' as const
    };
    const openai = { name: 'OpenAI', key: 'openai', domain: 'openai.com', source: 'bio' as const };
    expect(checkProfileMatchesCompany('Meta', metabase)).toBe(false);
    expect(checkProfileMatchesCompany('AI', openai)).toBe(false);
    expect(checkProfileMatchesCompany('Acme Labs Research', company)).toBe(false);
  });
});

describe('parsing the runs', () => {
  it('reads the profile LinkedIn found', () => {
    const runContext = {
      action: {
        linkedin_profile_url: 'https://www.linkedin.com/in/ada-sample',
        company_name: 'Acme'
      }
    };
    expect(parseProfile(runContext)).toEqual({
      url: 'https://www.linkedin.com/in/ada-sample',
      companyName: 'Acme'
    });
    expect(parseProfile({ action: { linkedin_profile_url: '' } })).toBeNull();
  });

  it('reads the phone, or nothing', () => {
    expect(parseWaterfallPhone({ end: { phone: '+1 415 555 0100' } })).toBe('+1 415 555 0100');
    expect(parseWaterfallPhone({ end: { phone: '' } })).toBe('');
    expect(parseWaterfallPhone(null)).toBe('');
  });
});
