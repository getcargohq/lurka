import { describe, expect, it } from 'vitest';
import { extractCompany, getCompanyDomain, getTitle } from './company';
import { buildEmailLookup, parseWaterfallEmail } from './email';

describe('the company someone names', () => {
  it('reads an @mention in the bio, with the website domain when it matches', () => {
    expect(
      extractCompany('RevOps lead @northfold. Coffee.', 'https://www.northfold.io/team')
    ).toEqual({
      name: '@northfold',
      key: 'northfold',
      domain: 'northfold.io',
      source: 'bio'
    });
  });

  it('skips past roles and falls back to a company website', () => {
    expect(extractCompany('ex-@bigco, now building', 'ledgerline.com')).toMatchObject({
      name: 'Ledgerline',
      domain: 'ledgerline.com',
      source: 'website'
    });
  });

  it('names nothing from a social or link-page website', () => {
    expect(extractCompany('Sales person', 'https://linktr.ee/someone')).toBeNull();
    expect(getCompanyDomain('https://x.com/someone')).toBe('');
    expect(getCompanyDomain('not a url')).toBe('');
  });

  it('reads a title up to where the bio names a company', () => {
    expect(getTitle('Head of Growth @Acme | ex-Stripe')).toBe('Head of Growth');
    expect(getTitle('VP Sales. Quayside for RevOps teams.')).toBe('VP Sales');
    expect(getTitle('Co-founder & CTO @Ledgerline')).toBe('Co-founder & CTO');
  });

  it('is empty when the first line names no job', () => {
    expect(getTitle('Argentine 🇦🇷 in the Bay Area 🇺🇸\nBuilding things')).toBe('');
    expect(getTitle('Coffee, code and long walks')).toBe('');
  });
});

describe('work email lookups', () => {
  it('looks up only plain full names with a company domain', () => {
    expect(buildEmailLookup('Daniel Okafor', 'https://ledgerline.com', '')).toEqual({
      firstName: 'Daniel',
      lastName: 'Okafor',
      companyDomain: 'ledgerline.com'
    });
    expect(buildEmailLookup('jk ⚡', 'https://ledgerline.com', '')).toBeNull();
    expect(buildEmailLookup('Ravi | Sales', 'https://quayside.co', '')).toBeNull();
    expect(buildEmailLookup('Lena Fischer', '', '')).toBeNull();
  });

  it('finds the email in the run context, or nothing', () => {
    expect(parseWaterfallEmail({ end: { email: 'Ada@Example.com' } })).toBe('ada@example.com');
    expect(parseWaterfallEmail({ nodes: { x: { result: 'found ben@example.com' } } })).toBe(
      'ben@example.com'
    );
    expect(parseWaterfallEmail({ end: { email: null } })).toBe('');
  });
});
