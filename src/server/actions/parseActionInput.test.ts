import { describe, expect, it } from 'vitest';
import { zodPostURLInput, zodSellsToInput } from '../../lib/validators';
import { parseActionInput } from './parseActionInput';

describe('parseActionInput', () => {
  it('passes valid input through, trimmed', () => {
    expect(parseActionInput(zodPostURLInput, '  https://x.com/a/status/12345  ')).toEqual({
      outcome: 'parsed',
      input: 'https://x.com/a/status/12345'
    });
  });

  it('answers the first problem in plain words', () => {
    const parsed = parseActionInput(zodPostURLInput, '');
    expect(parsed.outcome === 'notParsed' ? parsed.failure.message : '').toBe(
      'Paste a link to a post on X or LinkedIn.'
    );
    const tooLong = parseActionInput(zodSellsToInput, 'a'.repeat(161));
    expect(tooLong.outcome === 'notParsed' ? tooLong.failure.message : '').toBe(
      'Keep it under 160 characters.'
    );
  });
});
