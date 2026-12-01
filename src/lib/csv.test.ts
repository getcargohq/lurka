import { describe, expect, it } from 'vitest';
import type { BoardPerson } from '../types';
import { buildPeopleCSV } from './csv';

function buildBoardPerson(overrides: Partial<BoardPerson>): BoardPerson {
  return {
    handle: 'ada',
    name: 'Ada Example',
    bio: '',
    title: 'Head of Sales',
    role: 'gtm',
    company: { name: 'Acme', key: 'acme', domain: 'acme.example', source: 'website' },
    website: 'https://acme.example',
    profileImageURL: '',
    followersCount: 10,
    email: 'ada@acme.example',
    emailStatus: 'found',
    phone: '',
    phoneStatus: 'notLooked',
    warmth: 72,
    engagements: [],
    postIDs: ['1'],
    reasons: ['Leads sales', 'Asked about pricing'],
    ...overrides
  };
}

describe('buildPeopleCSV', () => {
  it('writes a header and one row per person, with found contacts only', () => {
    const [header = '', row] = buildPeopleCSV(
      [buildBoardPerson({ phone: '+1 555 0100', phoneStatus: 'notFound' })],
      null
    ).split('\n');

    expect(header.startsWith('name,x_handle,x_url,')).toBe(true);
    expect(row).toBe(
      'Ada Example,ada,https://x.com/ada,Head of Sales,Acme,acme.example,72,1,,,ada@acme.example,,Leads sales; Asked about pricing'
    );
  });

  it('quotes commas and quotes, and never lets a cell run as a formula', () => {
    const [, row = ''] = buildPeopleCSV(
      [buildBoardPerson({ name: '=HYPERLINK("x")', title: 'Sales, EMEA' })],
      null
    ).split('\n');

    expect(row.startsWith(`"'=HYPERLINK(""x"")",ada,`)).toBe(true);
    expect(row).toContain('"Sales, EMEA"');
  });
});
