import { describe, expect, it } from 'vitest';
import {
  buildDigestText,
  buildQuoteText,
  getAutopostStep,
  getTemplateIndex,
  isPostable
} from './autopostText';
import { buildBotSummary } from './botFixtures';

const answerURL = 'https://lurka.example/p/2000';
const day = '2026-11-28';
const pending = { postID: '2000', day, pickedAt: '2026-11-28T14:00:00.000Z' };
const now = Date.parse('2026-11-28T16:00:00.000Z');

describe('the quote post', () => {
  it('says the counts and the link, and tags nobody', () => {
    const summary = buildBotSummary(37, 1240);
    const texts = [0, 1, 2, 3].map((index) => buildQuoteText(summary, answerURL, day, index));

    for (const text of texts) {
      expect(text).toContain('1,240');
      expect(text).toContain('37');
      expect(text.endsWith(answerURL)).toBe(true);
      expect(text).not.toContain('@');
      expect(text).not.toContain('acme');
      expect(isPostable(text)).toBe(true);
    }
  });

  it('never says the same thing twice in a row, and starts somewhere new each day', () => {
    const summary = buildBotSummary(37, 1240);
    const today = [0, 1, 2].map((index) => buildQuoteText(summary, answerURL, day, index));

    expect(new Set(today).size).toBe(3);
    expect(getTemplateIndex('2026-11-29', 0, 4)).toBe((getTemplateIndex(day, 0, 4) + 1) % 4);
  });

  it('speaks of one buyer in the singular', () => {
    const texts = [0, 1, 2, 3].map((index) =>
      buildQuoteText(buildBotSummary(1, 80), answerURL, day, index)
    );

    expect(texts.join(' ')).not.toContain('1 of them look like');
  });

  it('refuses a post that tags someone or runs past 280 characters', () => {
    expect(isPostable('Look at @acme')).toBe(false);
    expect(isPostable('x'.repeat(281))).toBe(false);
  });
});

describe('what a picked launch does on a tick', () => {
  const text = () => 'post text';

  it('posts a finished read with buyers', () => {
    const result = { outcome: 'done' as const, summary: buildBotSummary(12, 300) };
    expect(getAutopostStep(pending, result, text, now)).toEqual({
      outcome: 'post',
      text: 'post text'
    });
  });

  it('drops a read with no buyers, and a failed read', () => {
    const empty = { outcome: 'done' as const, summary: buildBotSummary(0, 300) };
    const failed = { outcome: 'failed' as const, reason: 'notReadable' as const, message: '' };

    expect(getAutopostStep(pending, empty, text, now)).toEqual({ outcome: 'drop' });
    expect(getAutopostStep(pending, failed, text, now)).toEqual({ outcome: 'drop' });
  });

  it('drops a read with buyers among fewer than 50 people who engaged', () => {
    const small = { outcome: 'done' as const, summary: buildBotSummary(2, 49) };
    const enough = { outcome: 'done' as const, summary: buildBotSummary(2, 50) };

    expect(getAutopostStep(pending, small, text, now)).toEqual({ outcome: 'drop' });
    expect(getAutopostStep(pending, enough, text, now)).toEqual({
      outcome: 'post',
      text: 'post text'
    });
  });

  it('waits for a running read, and drops one that waited more than 30 hours', () => {
    const running = { outcome: 'queued' as const, place: 2, isBudgetSpent: false };

    expect(getAutopostStep(pending, running, text, now)).toEqual({ outcome: 'wait' });
    expect(getAutopostStep(pending, running, text, now + 31 * 60 * 60 * 1000)).toEqual({
      outcome: 'drop'
    });
  });
});

describe('the digest', () => {
  it('lists yesterday’s reads with buyers, most first, three at most', () => {
    const reads = [
      { summary: buildBotSummary(5, 100), answerURL: 'https://lurka.example/p/1' },
      { summary: buildBotSummary(0, 900), answerURL: 'https://lurka.example/p/2' },
      { summary: buildBotSummary(40, 2000), answerURL: 'https://lurka.example/p/3' },
      { summary: buildBotSummary(9, 300), answerURL: 'https://lurka.example/p/4' },
      { summary: buildBotSummary(2, 50), answerURL: 'https://lurka.example/p/5' }
    ];

    const text = buildDigestText(reads, day);

    expect(text).not.toBeNull();
    const lines = String(text).split('\n').slice(2);
    expect(lines).toEqual([
      '40 of 2,000 could buy: https://lurka.example/p/3',
      '9 of 300 could buy: https://lurka.example/p/4',
      '5 of 100 could buy: https://lurka.example/p/1'
    ]);
    expect(isPostable(String(text))).toBe(true);
  });

  it('leaves out reads with fewer than 50 people who engaged', () => {
    const text = buildDigestText(
      [
        { summary: buildBotSummary(7, 7), answerURL: 'https://lurka.example/p/6' },
        { summary: buildBotSummary(3, 80), answerURL: 'https://lurka.example/p/7' }
      ],
      day
    );

    expect(String(text).split('\n').slice(2)).toEqual([
      '3 of 80 could buy: https://lurka.example/p/7'
    ]);
  });

  it('is skipped when no read found a buyer', () => {
    expect(buildDigestText([{ summary: buildBotSummary(0, 10), answerURL }], day)).toBeNull();
  });
});
