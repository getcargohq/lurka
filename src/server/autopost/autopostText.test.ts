import { describe, expect, it } from 'vitest';
import { buildPostSummary } from '../../lib/testFixtures';
import {
  buildDigestText,
  buildQuoteText,
  checkFitsPost,
  getAutopostStep,
  isPostable
} from './autopostText';

const ANSWER_URL = 'https://lurka.example/p/2000';
const DAY = '2026-11-28';
const PENDING = { postID: '2000', day: DAY, pickedAt: '2026-11-28T14:00:00.000Z' };
const NOW = Date.parse('2026-11-28T16:00:00.000Z');

describe('the quote post', () => {
  it('says the counts and the link, and tags nobody', () => {
    const summary = buildPostSummary(37, 1240);
    const texts = [0, 1, 2, 3].map((index) => buildQuoteText(summary, ANSWER_URL, DAY, index));

    for (const text of texts) {
      expect(text).toContain('1,240');
      expect(text).toContain('37');
      expect(text.endsWith(ANSWER_URL)).toBe(true);
      expect(text).not.toContain('@');
      expect(text).not.toContain('acme');
      expect(isPostable(text)).toBe(true);
    }
  });

  it('never says the same thing twice in a row, and starts somewhere new each day', () => {
    const summary = buildPostSummary(37, 1240);
    const today = [0, 1, 2].map((index) => buildQuoteText(summary, ANSWER_URL, DAY, index));

    expect(new Set(today).size).toBe(3);
    expect(buildQuoteText(summary, ANSWER_URL, '2026-11-29', 0)).toBe(today[1]);
  });

  it('speaks of one buyer in the singular', () => {
    const texts = [0, 1, 2, 3].map((index) =>
      buildQuoteText(buildPostSummary(1, 80), ANSWER_URL, DAY, index)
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
    const result = { outcome: 'done' as const, summary: buildPostSummary(12, 300) };
    expect(getAutopostStep(PENDING, result, text, NOW)).toEqual({
      outcome: 'post',
      text: 'post text'
    });
  });

  it('drops a read with no buyers, and a failed read', () => {
    const empty = { outcome: 'done' as const, summary: buildPostSummary(0, 300) };
    const failed = { outcome: 'failed' as const, reason: 'notReadable' as const, message: '' };

    expect(getAutopostStep(PENDING, empty, text, NOW)).toEqual({ outcome: 'drop' });
    expect(getAutopostStep(PENDING, failed, text, NOW)).toEqual({ outcome: 'drop' });
  });

  it('drops a read with buyers among fewer than 20 people who engaged', () => {
    const small = { outcome: 'done' as const, summary: buildPostSummary(2, 19) };
    const enough = { outcome: 'done' as const, summary: buildPostSummary(2, 20) };

    expect(getAutopostStep(PENDING, small, text, NOW)).toEqual({ outcome: 'drop' });
    expect(getAutopostStep(PENDING, enough, text, NOW)).toEqual({
      outcome: 'post',
      text: 'post text'
    });
  });

  it('waits for a running read, and drops one that waited more than 30 hours', () => {
    const running = { outcome: 'queued' as const, place: 2, isBudgetSpent: false };

    expect(getAutopostStep(PENDING, running, text, NOW)).toEqual({ outcome: 'wait' });
    expect(getAutopostStep(PENDING, running, text, NOW + 31 * 60 * 60 * 1000)).toEqual({
      outcome: 'drop'
    });
  });
});

describe('the digest', () => {
  it('lists yesterday’s reads with buyers, most first, three at most', () => {
    const reads = [
      { summary: buildPostSummary(5, 100), answerURL: 'https://lurka.example/p/1' },
      { summary: buildPostSummary(0, 900), answerURL: 'https://lurka.example/p/2' },
      { summary: buildPostSummary(40, 2000), answerURL: 'https://lurka.example/p/3' },
      { summary: buildPostSummary(9, 300), answerURL: 'https://lurka.example/p/4' },
      { summary: buildPostSummary(2, 50), answerURL: 'https://lurka.example/p/5' }
    ];

    const text = buildDigestText(reads, DAY);

    expect(text).not.toBeNull();
    const lines = String(text).split('\n').slice(2);
    expect(lines).toEqual([
      '@acme: 40 of 2,000 could buy: https://lurka.example/p/3',
      '@acme: 9 of 300 could buy: https://lurka.example/p/4',
      '@acme: 5 of 100 could buy: https://lurka.example/p/1'
    ]);
    expect(checkFitsPost(String(text))).toBe(true);
  });

  it('tags the author of each launch it lists, and leaves out a handle X would not allow', () => {
    const tagged = buildPostSummary(4, 60);
    tagged.post.authorHandle = 'founder_one';
    const broken = buildPostSummary(9, 90);
    broken.post.authorHandle = 'not a handle';

    const text = buildDigestText(
      [
        { summary: tagged, answerURL: 'https://lurka.example/p/8' },
        { summary: broken, answerURL: 'https://lurka.example/p/9' }
      ],
      DAY
    );

    expect(String(text).split('\n').slice(2)).toEqual([
      '@founder_one: 4 of 60 could buy: https://lurka.example/p/8'
    ]);
  });

  it('drops its last lines until it fits in one post', () => {
    const longURL = `https://lurka.example/p/${'1'.repeat(90)}`;
    const reads = [30, 20, 10].map((couldBuy) => ({
      summary: buildPostSummary(couldBuy, 500),
      answerURL: `${longURL}${couldBuy}`
    }));

    const text = String(buildDigestText(reads, DAY));

    expect(checkFitsPost(text)).toBe(true);
    expect(text).toContain(`${longURL}30`);
    expect(text).not.toContain(`${longURL}10`);
  });

  it('leaves out reads with fewer than 20 people who engaged', () => {
    const text = buildDigestText(
      [
        { summary: buildPostSummary(7, 7), answerURL: 'https://lurka.example/p/6' },
        { summary: buildPostSummary(3, 80), answerURL: 'https://lurka.example/p/7' }
      ],
      DAY
    );

    expect(String(text).split('\n').slice(2)).toEqual([
      '@acme: 3 of 80 could buy: https://lurka.example/p/7'
    ]);
  });

  it('is skipped when no read found a buyer', () => {
    expect(
      buildDigestText([{ summary: buildPostSummary(0, 10), answerURL: ANSWER_URL }], DAY)
    ).toBeNull();
  });
});
