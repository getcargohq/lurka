import { describe, expect, it } from 'vitest';
import { defaultEmailCount, defaultTopCount, parseCommand } from './arguments';

const postID = '2123850834622742627';
const postLink = `https://x.com/sample/status/${postID}`;

function parseRequest(argv: string[]) {
  const parsed = parseCommand(argv);
  if (parsed.outcome !== 'check') throw new Error(`Expected a check, got ${parsed.outcome}`);
  return parsed.request;
}

describe('parseCommand', () => {
  it('reads a post link with safe defaults: no spending, save on, everyone up to the cap', () => {
    expect(parseRequest(['check', postLink])).toEqual({
      postID,
      isConfirmed: false,
      sellsTo: null,
      shouldSave: true,
      emailCount: 0,
      shouldCheckPromoters: true,
      format: 'markdown',
      topCount: defaultTopCount,
      sortCap: 2000,
      timeLimitMinutes: null,
      isFresh: false
    });
  });

  it('takes a bare post id', () => {
    expect(parseRequest(['check', postID]).postID).toBe(postID);
  });

  it('reads every flag, in both spellings of a value', () => {
    const request = parseRequest([
      'check',
      '--yes',
      '--sells-to',
      'GTM tools for B2B sales teams',
      '--no-save',
      '--no-promoter-check',
      '--top=5',
      '--max-people',
      '300',
      '--time-limit=9',
      '--json',
      '--fresh',
      postLink
    ]);
    expect(request).toMatchObject({
      isConfirmed: true,
      sellsTo: 'GTM tools for B2B sales teams',
      shouldSave: false,
      shouldCheckPromoters: false,
      topCount: 5,
      sortCap: 300,
      timeLimitMinutes: 9,
      format: 'json',
      isFresh: true
    });
  });

  it('looks up the default number of emails, or the number given', () => {
    expect(parseRequest(['check', postID, '--emails']).emailCount).toBe(defaultEmailCount);
    expect(parseRequest(['check', postID, '--emails', '12']).emailCount).toBe(12);
    expect(parseRequest(['check', postID, '--emails=3']).emailCount).toBe(3);
  });

  it('keeps a post given after --emails as the post, not a count', () => {
    expect(parseRequest(['check', '--emails', postID]).postID).toBe(postID);
  });

  it('refuses what is not a post, and says how to pass one', () => {
    expect(parseCommand(['check', 'https://example.com/not-a-post'])).toMatchObject({
      outcome: 'notParsed',
      message: expect.stringContaining('x.com/name/status')
    });
    expect(parseCommand(['check'])).toMatchObject({ outcome: 'notParsed' });
    expect(parseCommand(['check', postID, postID])).toMatchObject({ outcome: 'notParsed' });
  });

  it('refuses a sort cap above the workspace cap and unknown options', () => {
    expect(parseCommand(['check', postID, '--max-people', '5000'])).toMatchObject({
      outcome: 'notParsed',
      message: '--max-people takes a number from 1 to 2000.'
    });
    expect(parseCommand(['check', postID, '--top', 'many'])).toMatchObject({
      outcome: 'notParsed',
      message: '--top takes a whole number.'
    });
    expect(parseCommand(['check', postID, '--loud'])).toMatchObject({ outcome: 'notParsed' });
    expect(parseCommand(['check', postID, '--sells-to'])).toMatchObject({ outcome: 'notParsed' });
  });

  it('answers help, the version and unknown commands', () => {
    expect(parseCommand([])).toEqual({ outcome: 'help', topic: 'general' });
    expect(parseCommand(['check', '--help'])).toEqual({ outcome: 'help', topic: 'check' });
    expect(parseCommand(['--version'])).toEqual({ outcome: 'version' });
    expect(parseCommand(['scan', postID])).toMatchObject({ outcome: 'notParsed' });
  });
});
