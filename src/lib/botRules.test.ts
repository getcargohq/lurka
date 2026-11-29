import { describe, expect, it } from 'vitest';
import { botAccount, botLimits, botNow, buildMention } from './botFixtures';
import { checkMention, getTargetPostID } from './botRules';

describe('the post a mention asks about', () => {
  it('is the post the mention replies to', () => {
    expect(getTargetPostID(buildMention())).toBe('1000');
  });

  it('asks about the thread’s first post when the mention sits under a reply', () => {
    const mention = buildMention({ repliedToID: '1500', conversationID: '1000' });
    expect(getTargetPostID(mention)).toBe('1000');
  });

  it('is a linked post when the mention carries an X or Twitter status link', () => {
    const mention = buildMention({
      repliedToID: null,
      repliedTo: null,
      linkURLs: ['https://twitter.com/acme/status/2000123']
    });

    expect(getTargetPostID(mention)).toBe('2000123');
  });

  it('prefers the link over the reply, since a link is the explicit ask', () => {
    const mention = buildMention({ linkURLs: ['https://x.com/acme/status/2000123?s=20'] });

    expect(getTargetPostID(mention)).toBe('2000123');
  });

  it('ignores links that are not posts', () => {
    const mention = buildMention({
      repliedToID: null,
      repliedTo: null,
      linkURLs: ['https://acme.example/pricing']
    });

    expect(getTargetPostID(mention)).toBeNull();
  });
});

describe('the rules a mention passes before any read', () => {
  const check = (overrides: Parameters<typeof buildMention>[0]) =>
    checkMention(buildMention(overrides), botAccount, botLimits, botNow);

  it('accepts a fresh mention from an established account', () => {
    expect(check({})).toEqual({ outcome: 'accepted', postID: '1000' });
  });

  it('ignores the bot’s own posts', () => {
    expect(check({ authorID: botAccount.userID })).toEqual({
      outcome: 'skipped',
      reason: 'ownPost'
    });
  });

  it('ignores mentions older than half an hour, so a first tick answers no backlog', () => {
    expect(check({ createdAt: '2026-11-28T14:29:00.000Z' })).toEqual({
      outcome: 'skipped',
      reason: 'tooOld'
    });
  });

  it('ignores accounts younger than 30 days', () => {
    const author = { userID: '42', createdAt: '2026-11-10T00:00:00.000Z', followersCount: 300 };

    expect(check({ author })).toEqual({ outcome: 'skipped', reason: 'youngAccount' });
  });

  it('ignores accounts with fewer than 20 followers, and keeps the ones at 20', () => {
    const author = (followersCount: number) => ({
      userID: '42',
      createdAt: '2024-01-01T00:00:00.000Z',
      followersCount
    });

    expect(check({ author: author(19) })).toEqual({ outcome: 'skipped', reason: 'fewFollowers' });
    expect(check({ author: author(20) }).outcome).toBe('accepted');
  });

  it('ignores a mention whose author X did not describe', () => {
    expect(check({ author: null })).toEqual({ outcome: 'skipped', reason: 'unknownAuthor' });
  });

  it('ignores a mention with no post to read', () => {
    expect(check({ repliedToID: null, repliedTo: null })).toEqual({
      outcome: 'skipped',
      reason: 'noTarget'
    });
  });

  it('ignores replies to the bot and to other mentions of it', () => {
    const toBot = { postID: '1000', authorID: botAccount.userID, text: '41 of 2,300 could buy.' };
    const toMention = { postID: '1000', authorID: '8', text: '@Lurka who could buy?' };

    expect(check({ repliedTo: toBot })).toEqual({ outcome: 'skipped', reason: 'botThread' });
    expect(check({ repliedTo: toMention })).toEqual({ outcome: 'skipped', reason: 'botThread' });
  });
});
