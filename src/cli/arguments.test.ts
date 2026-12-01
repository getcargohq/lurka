import { describe, expect, it } from 'vitest';
import { DEFAULT_EMAIL_COUNT, DEFAULT_TOP_COUNT, parseCommand } from './arguments';

const POST_ID = '2123850834622742627';
const POST_LINK = `https://x.com/sample/status/${POST_ID}`;

function parseRequest(argv: string[]) {
  const parsed = parseCommand(argv);
  if (parsed.outcome !== 'check') throw new Error(`Expected a check, got ${parsed.outcome}`);
  return parsed.request;
}

describe('parseCommand', () => {
  it('reads a post link with safe defaults: no spending, save on, everyone up to the cap', () => {
    expect(parseRequest(['check', POST_LINK])).toEqual({
      postID: POST_ID,
      isConfirmed: false,
      sellsTo: null,
      shouldSave: true,
      emailCount: 0,
      shouldCheckPromoters: true,
      format: 'markdown',
      topCount: DEFAULT_TOP_COUNT,
      sortCap: 2000,
      timeLimitMinutes: null,
      isFresh: false
    });
  });

  it('takes a bare post id', () => {
    expect(parseRequest(['check', POST_ID]).postID).toBe(POST_ID);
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
      POST_LINK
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
    expect(parseRequest(['check', POST_ID, '--emails']).emailCount).toBe(DEFAULT_EMAIL_COUNT);
    expect(parseRequest(['check', POST_ID, '--emails', '12']).emailCount).toBe(12);
    expect(parseRequest(['check', POST_ID, '--emails=3']).emailCount).toBe(3);
  });

  it('keeps a post given after --emails as the post, not a count', () => {
    expect(parseRequest(['check', '--emails', POST_ID]).postID).toBe(POST_ID);
  });

  it('refuses what is not a post, and says how to pass one', () => {
    expect(parseCommand(['check', 'https://example.com/not-a-post'])).toMatchObject({
      outcome: 'notParsed',
      message: expect.stringContaining('x.com/name/status')
    });
    expect(parseCommand(['check'])).toMatchObject({ outcome: 'notParsed' });
    expect(parseCommand(['check', POST_ID, POST_ID])).toMatchObject({ outcome: 'notParsed' });
  });

  it('refuses a sort cap above the workspace cap and unknown options', () => {
    expect(parseCommand(['check', POST_ID, '--max-people', '5000'])).toMatchObject({
      outcome: 'notParsed',
      message: '--max-people takes a number from 1 to 2000.'
    });
    expect(parseCommand(['check', POST_ID, '--top', 'many'])).toMatchObject({
      outcome: 'notParsed',
      message: '--top takes a whole number.'
    });
    expect(parseCommand(['check', POST_ID, '--loud'])).toMatchObject({ outcome: 'notParsed' });
    expect(parseCommand(['check', POST_ID, '--sells-to'])).toMatchObject({ outcome: 'notParsed' });
  });

  it('answers help, the version and unknown commands', () => {
    expect(parseCommand([])).toEqual({ outcome: 'help', topic: 'general' });
    expect(parseCommand(['check', '--help'])).toEqual({ outcome: 'help', topic: 'check' });
    expect(parseCommand(['--version'])).toEqual({ outcome: 'version' });
    expect(parseCommand(['scan', POST_ID])).toMatchObject({ outcome: 'notParsed' });
  });
});
