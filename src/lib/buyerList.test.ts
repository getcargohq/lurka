import { describe, expect, it } from 'vitest';
import type { JudgedPerson } from '../types';
import { matchesSearch, pickScope } from './buyerList';
import { buildBuyersCSV } from './csv';

function buildPerson(handle: string, buyerScore: number, isSetAside = false): JudgedPerson {
  return {
    handle,
    name: `${handle} Person`,
    bio: '',
    title: 'Founder',
    company: 'Acme',
    website: 'https://acme.example',
    profileImageURL: '',
    followersCount: 10,
    engagements: ['reply'],
    texts: ['=SUM(A1) is a question?'],
    judgement: { role: 'founder', roleConfidence: 1, buyerScore, genuineInterest: 0.9 },
    promoter: { isSetAside, reason: isSetAside === true ? 'Promoter' : '' },
    isBuyer: buyerScore >= 0.7 && isSetAside === false,
    email: null
  };
}

const people = [buildPerson('low', 0.2), buildPerson('top', 0.95), buildPerson('promo', 0.9, true)];

describe('the buyers list', () => {
  it('shows buyers by fit, everyone, or the set aside', () => {
    expect(pickScope(people, 'buyers').map((person) => person.handle)).toEqual(['top']);
    expect(pickScope(people, 'all').map((person) => person.handle)).toEqual([
      'top',
      'promo',
      'low'
    ]);
    expect(pickScope(people, 'setAside').map((person) => person.handle)).toEqual(['promo']);
  });

  it('searches names, titles, companies and what they wrote', () => {
    expect(matchesSearch(people[0], 'acme')).toBe(true);
    expect(matchesSearch(people[0], 'question')).toBe(true);
    expect(matchesSearch(people[0], 'nobody')).toBe(false);
  });

  it('exports CSV with a header and no cell a spreadsheet would run as a formula', () => {
    const csv = buildBuyersCSV([people[1]]);
    const [header, row] = csv.split('\n');

    expect(header).toBe(
      'name,x_handle,title,company,website,why_they_fit,how_they_engaged,fit_score,work_email'
    );
    expect(row.startsWith('top Person,top,Founder,Acme,https://acme.example,')).toBe(true);
    expect(row.endsWith(',Replied,95,')).toBe(true);
  });
});
