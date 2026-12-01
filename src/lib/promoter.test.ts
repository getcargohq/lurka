import { describe, expect, it } from 'vitest';
import { buildPromoterState, decidePromoter, getRecentActivity } from './promoter';
import { buildWritten } from './testFixtures';

const POST_AT = '2026-11-20T16:00:00.000Z';

function repost(author: string, text: string, at: string) {
  return buildWritten('sam', `rt-${author}-${at}`, at, {
    is_retweet: true,
    retweeted_tweet: { text, author: { handle: author } }
  });
}

const answer = (launchPromoter: number, score = 0) => ({
  answers: {
    launchPromoter: { noul: launchPromoter },
    promoCount: { score, legend: { '0': '0', '3': '3-4', '4': '5-9' } }
  }
});

describe('recent activity', () => {
  it('counts reposts apart from what they wrote', () => {
    const activity = getRecentActivity(
      [buildWritten('sam', 'p1', POST_AT), repost('acme', 'Our new office', POST_AT)],
      'sam',
      POST_AT
    );
    expect(activity.originals).toHaveLength(1);
    expect(activity.reposts).toHaveLength(1);
    expect(
      buildPromoterState({ handle: 'sam', bio: '', followersCount: 1 }, activity).repost_share
    ).toBe(0.5);
  });

  it('counts distinct launches by others boosted within a week of the post', () => {
    const activity = getRecentActivity(
      [
        repost('acme', 'Introducing Acme Agents', '2026-11-19T10:00:00.000Z'),
        repost('acme', 'Acme is live on Product Hunt', '2026-11-19T12:00:00.000Z'),
        repost('beta', 'We just shipped Beta 2', '2026-11-18T10:00:00.000Z'),
        repost('gamma', 'Launching Gamma today', '2026-10-01T10:00:00.000Z'),
        repost('sam', 'Introducing my own thing', '2026-11-19T10:00:00.000Z'),
        buildWritten('sam', 'q1', '2026-11-20T09:00:00.000Z', {
          quoted_tweet: { tweet_id: 'x', text: 'Announcing Delta', author: { handle: 'delta' } }
        })
      ],
      'sam',
      POST_AT
    );
    expect(activity.launchesBoostedThisWeek).toBe(3);
  });
});

describe('the paid promoter verdict', () => {
  const quiet = { originals: [], reposts: [], launchesBoostedThisWeek: 0 };

  it('sets aside at launchPromoter 0.5, and says how many posts', () => {
    const verdict = decidePromoter(answer(0.62, 3.4), 500, quiet);
    expect(verdict.isSetAside).toBe(true);
    expect(verdict.reason).toContain('3-4 of their last 0 posts');
    expect(decidePromoter(answer(0.45), 500, quiet).isSetAside).toBe(false);
  });

  it('is stricter with large accounts', () => {
    expect(decidePromoter(answer(0.42), 25_000, quiet).isSetAside).toBe(true);
    expect(decidePromoter(answer(0.42), 19_000, quiet).isSetAside).toBe(false);
  });

  it('sets aside anyone who boosted several launches the week of the post, whatever Jev says', () => {
    const verdict = decidePromoter(answer(0.1), 100, { ...quiet, launchesBoostedThisWeek: 4 });
    expect(verdict).toMatchObject({
      isSetAside: true,
      reason: 'Promoted 4 different launches this week'
    });
  });

  it('keeps someone when Jev did not answer', () => {
    expect(decidePromoter(undefined, 100, quiet).isSetAside).toBe(false);
  });
});
