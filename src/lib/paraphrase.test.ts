import { describe, expect, it } from 'vitest';
import {
  buildParaphraseRequest,
  checkIsParaphraseSafe,
  describeWithoutWords,
  getPublicRole,
  parseParaphrases
} from './paraphrase';

describe('paraphrases for public pages', () => {
  it('refuses anything that lifts four words, names a handle, links or quotes', () => {
    const said = 'How do you version the plays? We break ours every quarter.';
    expect(checkIsParaphraseSafe(said, 'Asked how to version plays without breaking them')).toBe(
      true
    );
    expect(checkIsParaphraseSafe(said, 'Says we break ours every quarter')).toBe(false);
    expect(checkIsParaphraseSafe(said, 'Asked @northfold about plays')).toBe(false);
    expect(checkIsParaphraseSafe(said, 'Shared https://example.com')).toBe(false);
    expect(checkIsParaphraseSafe(said, '“Versioning”')).toBe(false);
    expect(checkIsParaphraseSafe(said, '')).toBe(false);
  });

  it('says how someone engaged when there is no safe paraphrase', () => {
    expect(describeWithoutWords('repost', '')).toBe('Reposted without a comment');
    expect(describeWithoutWords('reply', 'Does it read quotes?')).toBe('Asked a question');
    expect(describeWithoutWords('quote', 'Nice one')).toBe('Quoted it with a comment');
  });

  it('shows a plain title or the group Jev chose, never a company', () => {
    expect(getPublicRole('RevOps lead', 'gtm')).toBe('RevOps lead');
    expect(getPublicRole('Head of Growth at a 40 person startup', 'gtm')).toBe('GTM and RevOps');
    expect(getPublicRole('CEO Acme', 'executive')).toBe('B2B execs');
    expect(getPublicRole('🌍 Implement A.I', 'agency')).toBe('Agencies');
    expect(getPublicRole('VP Sales', 'gtm')).toBe('VP Sales');
    expect(getPublicRole('', 'executive')).toBe('B2B execs');
  });

  it('asks once for every buyer and reads the answers by index, as an object or JSON text', () => {
    expect(buildParaphraseRequest(['a', 'b']).prompt).toBe('0: a\n1: b');
    expect(
      parseParaphrases({ answer: { items: [{ index: 1, said: ' Asked a thing ' }] } })[1]
    ).toBe('Asked a thing');
    expect(parseParaphrases({ answer: '{"items":[{"index":0,"said":"Wants it"}]}' })[0]).toBe(
      'Wants it'
    );
    expect(parseParaphrases({ answer: 'not json' })).toEqual([]);
  });
});
