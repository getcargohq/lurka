import { describe, expect, it } from 'vitest';
import { BOT_CONFIG } from '../../lib/lurkaConfig';
import { buildPostSummary } from '../../lib/testFixtures';
import type { PublicResult } from '../../types';
import { getPendingStep } from './botReply';

const ANSWER_URL = 'https://lurka.example/p/1000';

const PENDING = { mentionID: '5001', postID: '1000', authorID: '42', at: '2026-11-28T14:59:00Z' };

const NOW = Date.parse('2026-11-28T15:00:00Z');

/** What the bot posts once a read is done, or once it failed, under a mention. */
function getReplyText(result: PublicResult, url = ANSWER_URL): string {
  const step = getPendingStep(PENDING, result, url, NOW);
  if (step.outcome !== 'reply') throw new Error(`Expected a reply, got ${step.outcome}.`);
  return step.text;
}

function getAnswerText(couldBuy: number, engaged: number, url = ANSWER_URL): string {
  return getReplyText({ outcome: 'done', summary: buildPostSummary(couldBuy, engaged) }, url);
}

const FAILED: PublicResult = { outcome: 'failed', reason: 'failed', message: 'X timed out' };

describe('the bot’s reply', () => {
  it('says how many of the people who engaged could buy, then the link', () => {
    expect(getAnswerText(41, 2300)).toBe(
      '41 of 2,300 people who engaged could buy. See the breakdown: https://lurka.example/p/1000'
    );
  });

  it('says plainly when nobody looks like a buyer', () => {
    expect(getAnswerText(0, 312)).toBe(
      'None of the 312 people who engaged look like buyers yet. See the breakdown: https://lurka.example/p/1000'
    );
  });

  it('says so when nobody engaged at all', () => {
    expect(getAnswerText(0, 0)).toBe(
      'Nobody has engaged with this post yet. See the breakdown: https://lurka.example/p/1000'
    );
  });

  it('stays under X’s limit with the largest counts and a long link', () => {
    const longURL = `https://lurka.example/p/${'9'.repeat(25)}`;

    expect(getAnswerText(9_999_999, 99_999_999, longURL).length).toBeLessThan(
      BOT_CONFIG.replyLimit
    );
    expect(getReplyText(FAILED, longURL).length).toBeLessThan(BOT_CONFIG.replyLimit);
  });

  it('never carries a handle or a name from the post', () => {
    const reply = getAnswerText(41, 2300);

    expect(reply.includes('@')).toBe(false);
    expect(reply.includes('Acme')).toBe(false);
    expect(reply.includes('acme')).toBe(false);
  });
});

describe('a waiting reply', () => {
  it('answers once the read is done', () => {
    const result = { outcome: 'done' as const, summary: buildPostSummary(41, 2300) };

    expect(getPendingStep(PENDING, result, ANSWER_URL, NOW)).toEqual({
      outcome: 'reply',
      text: '41 of 2,300 people who engaged could buy. See the breakdown: https://lurka.example/p/1000'
    });
  });

  it('says once that a read failed', () => {
    expect(getPendingStep(PENDING, FAILED, ANSWER_URL, NOW)).toEqual({
      outcome: 'reply',
      text: 'I could not read this post just now. Try again in a few minutes: https://lurka.example/p/1000'
    });
  });

  it('stays quiet on a post that cannot be read, such as a private one', () => {
    const result = { outcome: 'failed' as const, reason: 'notReadable' as const, message: '' };

    expect(getPendingStep(PENDING, result, ANSWER_URL, NOW)).toEqual({ outcome: 'drop' });
  });

  it('waits while the read runs, and gives up after half an hour', () => {
    const running = { outcome: 'running' as const, startedAt: '', post: null, progress: null };
    const later = Date.parse('2026-11-28T15:30:00Z');

    expect(getPendingStep(PENDING, running, ANSWER_URL, NOW)).toEqual({ outcome: 'wait' });
    expect(getPendingStep(PENDING, running, ANSWER_URL, later)).toEqual({ outcome: 'drop' });
  });
});
