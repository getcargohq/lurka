import { describe, expect, it } from 'vitest';
import type { LaunchCandidate } from '../../types';
import { AUTOPOST_NOW, buildLaunch } from './autopostFixtures';
import { buildLaunchQuery, getLaunchScore, getLaunchWindow, rankLaunches } from './launchDiscovery';

const BOT_ID = '900';

/** Whether ranking keeps a launch, or the one reason it skips it. */
function getVerdict(launch: LaunchCandidate) {
  const { ranked, skipped } = rankLaunches([launch], BOT_ID, AUTOPOST_NOW);
  if (ranked.length > 0) return { outcome: 'kept' };
  return { outcome: 'skipped', reason: Object.keys(skipped)[0] };
}

function buildAuthor(overrides: Record<string, unknown>) {
  const author = buildLaunch().author;
  if (author === null) throw new Error('The fixture launch has an author.');
  return { ...author, ...overrides };
}

describe('the launch search', () => {
  it('asks for launch phrases in English, never reposts or replies', () => {
    expect(buildLaunchQuery(['launching today', 'is live'])).toBe(
      '("launching today" OR "is live") lang:en -is:retweet -is:reply'
    );
  });

  it('keeps the default query within the 512 characters recent search allows', () => {
    expect(buildLaunchQuery().length).toBeLessThanOrEqual(512);
  });

  it('looks at posts from 72 to 12 hours ago, in whole seconds', () => {
    expect(getLaunchWindow(Date.parse('2026-11-28T16:00:00.500Z'))).toEqual({
      startTime: '2026-11-25T16:00:00Z',
      endTime: '2026-11-28T04:00:00Z'
    });
  });
});

describe('which launches are worth reading', () => {
  it('weighs quotes over replies over reposts', () => {
    expect(getLaunchScore(buildLaunch({ replyCount: 10, repostCount: 10, quoteCount: 10 }))).toBe(
      60
    );
  });

  it('keeps a well engaged launch by an established account', () => {
    expect(getVerdict(buildLaunch())).toEqual({ outcome: 'kept' });
  });

  it.each([
    ['ownPost', buildLaunch({ author: buildAuthor({ userID: BOT_ID }) })],
    ['outsideWindow', buildLaunch({ createdAt: '2026-11-28T10:00:00.000Z' })],
    ['outsideWindow', buildLaunch({ createdAt: '2026-11-25T10:00:00.000Z' })],
    ['unknownAuthor', buildLaunch({ author: null })],
    ['youngAccount', buildLaunch({ author: buildAuthor({ createdAt: '2026-11-01T00:00:00Z' }) })],
    ['fewFollowers', buildLaunch({ author: buildAuthor({ followersCount: 120 }) })],
    ['botAccount', buildLaunch({ author: buildAuthor({ handle: 'launch_bot' }) })],
    ['botAccount', buildLaunch({ author: buildAuthor({ description: 'An automated account.' }) })],
    ['giveaway', buildLaunch({ text: 'Launching today! Giveaway: follow & RT to win.' })],
    ['crypto', buildLaunch({ text: 'Our memecoin is live on Solana.' })],
    ['crypto', buildLaunch({ cashtagCount: 1 })],
    [
      'crypto',
      buildLaunch({ text: 'Our perpetuals exchange just launched, trade with leverage.' })
    ],
    ['notProduct', buildLaunch({ text: 'Slides from my magazine feature are now live.' })],
    ['tagSpam', buildLaunch({ hashtagCount: 8 })],
    ['tagSpam', buildLaunch({ mentionCount: 6 })],
    ['lowEngagement', buildLaunch({ replyCount: 1 })],
    ['lowEngagement', buildLaunch({ replyCount: 5, repostCount: 3, quoteCount: 0 })]
  ])('skips a launch for %s', (reason, launch) => {
    expect(getVerdict(launch)).toEqual({ outcome: 'skipped', reason });
  });

  it('ranks by score, keeps each author once, and counts what it skipped', () => {
    const low = buildLaunch({ postID: '2001', replyCount: 20, repostCount: 10, quoteCount: 0 });
    const high = buildLaunch({ postID: '2002', replyCount: 90 });
    const other = buildLaunch({
      postID: '2003',
      replyCount: 60,
      author: buildAuthor({ userID: '71', handle: 'globex' })
    });
    const shill = buildLaunch({ postID: '2004', cashtagCount: 2 });

    const { ranked, skipped } = rankLaunches([low, high, other, shill], BOT_ID, AUTOPOST_NOW);

    expect(ranked.map((launch) => launch.postID)).toEqual(['2002', '2003']);
    expect(skipped).toEqual({ crypto: 1, sameAuthor: 1 });
  });
});
