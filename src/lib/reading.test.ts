import { describe, expect, it } from 'vitest';
import { checkIsRefreshable, describeFeedItem, getReadingSteps, planPublicRead } from './reading';
import { buildPerson, buildPostSummary, getAt } from './testFixtures';

describe('a read in progress', () => {
  it('starts a read once: answered, running, or stale and started again', () => {
    const now = Date.parse('2026-11-28T12:00:00.000Z');
    expect(planPublicRead(null, now)).toBe('start');
    expect(planPublicRead({ status: 'done', result: buildPostSummary(1, 10) }, now)).toBe(
      'answered'
    );
    const running = { status: 'running' as const, post: null, progress: null };
    expect(planPublicRead({ ...running, startedAt: '2026-11-28T11:59:00.000Z' }, now)).toBe(
      'running'
    );
    expect(planPublicRead({ ...running, startedAt: '2026-11-28T11:00:00.000Z' }, now)).toBe(
      'start'
    );
    expect(
      planPublicRead({ status: 'failed', reason: 'failed', message: '', failedAt: '' }, now)
    ).toBe('start');
  });

  it('leaves a public post waiting in line where it is', () => {
    const now = Date.parse('2026-11-28T12:00:00.000Z');
    expect(planPublicRead({ status: 'queued', queuedAt: '2026-11-27T12:00:00.000Z' }, now)).toBe(
      'queued'
    );
    expect(planPublicRead(null, now)).toBe('start');
  });

  it('marks the steps done, now and next', () => {
    const steps = getReadingSteps(
      {
        stage: 'sorting',
        peopleCount: 214,
        sortedCount: 87,
        candidateCount: 0,
        checkedCount: 0,
        buyerCount: 12,
        setAsideCount: 0,
        feed: []
      },
      '2123850834622742627'
    );
    expect(steps.map((step) => step.state)).toEqual(['done', 'now', 'next', 'next']);
    expect(getAt(steps, 1).note).toBe('87 / 214');
    expect(getAt(steps, 0).label).toBe('Collected replies, reposts and quotes');
    expect(getReadingSteps(null, 'li-7531920733443121152').map((step) => step.label)).toEqual([
      'Collecting reactions and comments',
      'Sorting each person',
      'Your answer'
    ]);
  });

  it('describes each person in the feed without naming them', () => {
    const buyer = describeFeedItem(buildPerson('ada', { name: 'Ada Example' }));
    expect(buyer).toEqual({
      description: 'RevOps lead, works at a matching company',
      verdict: 'couldBuy'
    });
    const promoter = describeFeedItem(
      buildPerson('ed', {
        isBuyer: false,
        promoter: {
          wasChecked: true,
          isSetAside: true,
          reason: 'Promoted 6 different launches this week',
          originalPostCount: 0,
          repostCount: 0,
          launchesBoostedThisWeek: 6
        }
      })
    );
    expect(promoter.verdict).toBe('setAside');
    expect(JSON.stringify([buyer, promoter])).not.toMatch(/ada|ed Sample/i);
  });
});

describe('refreshing a public answer', () => {
  it('is offered once the answer is more than a day old', () => {
    const now = Date.parse('2026-12-03T12:00:00.000Z');
    expect(checkIsRefreshable('2026-12-03T00:00:00.000Z', now)).toBe(false);
    expect(checkIsRefreshable('2026-12-02T12:00:00.000Z', now)).toBe(false);
    expect(checkIsRefreshable('2026-12-02T11:59:00.000Z', now)).toBe(true);
    expect(checkIsRefreshable('not a date', now)).toBe(false);
  });
});
