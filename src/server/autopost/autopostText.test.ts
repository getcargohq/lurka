import { describe, expect, it } from 'vitest';
import { buildPostSummary, getAt } from '../../lib/testFixtures';
import type { AutopostDigestRead } from '../../types';
import {
  buildDigest,
  buildLaunchReplyText,
  checkFitsPost,
  getAutopostStep,
  isPostable
} from './autopostText';

const ANSWER_URL = 'https://lurka.example/p/2000';
const DAY = '2026-11-28';
const PENDING = { postID: '2000', day: DAY, pickedAt: '2026-11-28T14:00:00.000Z' };
const NOW = Date.parse('2026-11-28T16:00:00.000Z');

describe('the reply under a launch', () => {
  it('speaks of this launch, gives the counts and the answer link, and tags nobody', () => {
    const summary = buildPostSummary(37, 1240);
    const texts = [0, 1, 2, 3].map((index) =>
      buildLaunchReplyText(summary, ANSWER_URL, DAY, index)
    );

    for (const text of texts) {
      expect(text).toContain('1,240');
      expect(text).toContain('37');
      expect(text.toLowerCase()).toContain('this launch');
      expect(text.endsWith(ANSWER_URL)).toBe(true);
      expect(text).not.toContain('@');
      expect(text).not.toContain('acme');
      expect(text).not.toContain('x.com');
      expect(isPostable(text)).toBe(true);
    }
  });

  it('never says the same thing twice in a row, and starts somewhere new each day', () => {
    const summary = buildPostSummary(37, 1240);
    const today = [0, 1, 2].map((index) => buildLaunchReplyText(summary, ANSWER_URL, DAY, index));

    expect(new Set(today).size).toBe(3);
    expect(buildLaunchReplyText(summary, ANSWER_URL, '2026-11-29', 0)).toBe(today[1]);
  });

  it('speaks of one buyer in the singular', () => {
    const texts = [0, 1, 2, 3].map((index) =>
      buildLaunchReplyText(buildPostSummary(1, 80), ANSWER_URL, DAY, index)
    );

    expect(texts.join(' ')).not.toContain('1 of them look like');
  });

  it('refuses a reply that tags someone or runs past 280 characters', () => {
    expect(isPostable('Look at @acme')).toBe(false);
    expect(isPostable('x'.repeat(281))).toBe(false);
  });
});

describe('what a picked launch does on a tick', () => {
  const text = () => 'reply text';

  it('replies with a finished read with buyers', () => {
    const result = { outcome: 'done' as const, summary: buildPostSummary(12, 300) };
    expect(getAutopostStep(PENDING, result, text, NOW)).toEqual({
      outcome: 'reply',
      text: 'reply text'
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
      outcome: 'reply',
      text: 'reply text'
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
  function buildRead(
    postID: string,
    couldBuy: number,
    engaged: number,
    handle = 'acme',
    companyHandle: string | null = null
  ): AutopostDigestRead {
    const summary = buildPostSummary(couldBuy, engaged);
    summary.post.authorHandle = handle;
    return { postID, summary, answerURL: `https://lurka.example/p/${postID}`, companyHandle };
  }

  function getDigest(reads: AutopostDigestRead[]): string {
    const digest = buildDigest(reads, DAY);
    if (digest === null) throw new Error('Expected a digest.');
    return digest;
  }

  /** The answer pages a digest links, in its order. */
  function getListedPostIDs(digest: string): string[] {
    return digest
      .split('\n')
      .slice(2)
      .map((line) => getAt(line.split('/p/'), 1));
  }

  it('lists yesterday’s big reads with buyers, most first, three at most, tagging each author when no company is known', () => {
    const reads = [
      buildRead('1', 5, 100, 'one'),
      buildRead('2', 0, 900, 'two'),
      buildRead('3', 40, 2000, 'three'),
      buildRead('4', 9, 300, 'four'),
      buildRead('5', 2, 150, 'five')
    ];

    const digest = getDigest(reads);

    expect(digest.split('\n').slice(2)).toEqual([
      '@three: 40 of 2,000 could buy: https://lurka.example/p/3',
      '@four: 9 of 300 could buy: https://lurka.example/p/4',
      '@one: 5 of 100 could buy: https://lurka.example/p/1'
    ]);
    expect(checkFitsPost(digest)).toBe(true);
  });

  it('tags the launching company in place of the author when the launch check found one', () => {
    const digest = getDigest([
      buildRead('1', 12, 400, 'founder', 'acmehq'),
      buildRead('2', 5, 150, 'maker')
    ]);

    expect(digest.split('\n').slice(2)).toEqual([
      '@acmehq: 12 of 400 could buy: https://lurka.example/p/1',
      '@maker: 5 of 150 could buy: https://lurka.example/p/2'
    ]);
    expect(digest).not.toContain('@founder');
  });

  it('leaves out reads with fewer than 50 people who engaged, and handles X would not allow', () => {
    const digest = getDigest([
      buildRead('6', 30, 49),
      buildRead('7', 9, 400, 'not a handle'),
      buildRead('8', 4, 50),
      buildRead('9', 3, 200)
    ]);

    expect(getListedPostIDs(digest)).toEqual(['8', '9']);
  });

  it('lists a single read under a header that speaks of one launch', () => {
    const digest = getDigest([buildRead('1', 6, 340), buildRead('2', 0, 900)]);
    const [header, blank, ...lines] = digest.split('\n');

    expect(lines).toEqual(['@acme: 6 of 340 could buy: https://lurka.example/p/1']);
    expect(blank).toBe('');
    expect(header).not.toContain('launches');
  });

  it('is skipped when no read is worth listing', () => {
    expect(buildDigest([buildRead('1', 0, 900), buildRead('2', 6, 30)], DAY)).toBeNull();
    expect(buildDigest([], DAY)).toBeNull();
  });

  it('drops its last lines until it fits, and is skipped when not even one fits', () => {
    const long = '1'.repeat(50);
    const reads = [30, 20, 10].map((couldBuy) => buildRead(`${long}${couldBuy}`, couldBuy, 500));

    const digest = getDigest(reads);
    expect(getListedPostIDs(digest)).toEqual([`${long}30`, `${long}20`]);
    expect(checkFitsPost(digest)).toBe(true);

    const longer = '1'.repeat(250);
    expect(
      buildDigest([buildRead(`${longer}a`, 3, 500), buildRead(`${longer}b`, 2, 500)], DAY)
    ).toBeNull();
  });
});
