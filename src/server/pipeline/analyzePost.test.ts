import { describe, expect, it } from 'vitest';
import { buildRawUser } from '../../lib/testFixtures';
import type { ReadProgress } from '../../types';
import { analyzePost } from './analyzePost';
import type { ActionRunner } from './pipeline.types';

const POST_ID = '100';
const POST = {
  tweet_id: POST_ID,
  text: 'Introducing our CRM',
  created_at: '2026-11-20T16:00:00.000Z',
  retweet_count: 2,
  reply_count: 3,
  quote_count: 1,
  view_count: 1000,
  author: buildRawUser('launcher', { bio: 'We sell a CRM to agencies' })
};

type Call = { action: string; data: Record<string, unknown> };

/** Shaped as the CLI returned them on 2026-11-27 and 2026-11-28. */
function buildRunner(options: {
  isDetailsBroken: boolean;
  isQuotesBroken: boolean;
  buyerScores: Record<string, number>;
}) {
  const calls: Call[] = [];
  const rateLimited = { userPosts: 0 };
  const runner: ActionRunner = {
    runConnector: async (integrationSlug, actionSlug, data) => {
      calls.push({ action: `${integrationSlug}.${actionSlug}`, data });
      if (actionSlug === 'getPostDetails') {
        if (options.isDetailsBroken === true)
          throw new Error('x.getPostDetails did not finish: No post');
        return POST;
      }
      if (actionSlug === 'getRetweeters') {
        return [
          buildRawUser('ada', { name: 'Ada Lane', website: 'https://northwind.example' }),
          buildRawUser('launcher')
        ];
      }
      if (actionSlug === 'getPostComments') {
        return [
          POST,
          {
            tweet_id: 'r1',
            text: 'How does it price for a team of five?',
            created_at: '2026-11-20T17:00:00.000Z',
            author: buildRawUser('ada')
          },
          {
            tweet_id: 'r2',
            text: 'old',
            created_at: '2026-10-01T00:00:00.000Z',
            author: buildRawUser('old')
          },
          {
            tweet_id: 'r3',
            text: 'gm',
            created_at: '2026-11-20T18:00:00.000Z',
            author: buildRawUser('promo')
          }
        ];
      }
      if (actionSlug === 'getQuoteTweets') {
        if (options.isQuotesBroken === true) {
          throw new Error('x.getQuoteTweets gave no answer in 120 s.');
        }
        return [
          {
            tweet_id: 'q1',
            text: 'Big launch!',
            created_at: '2026-11-20T19:00:00.000Z',
            author: buildRawUser('cy'),
            quoted_tweet: { tweet_id: POST_ID }
          },
          {
            tweet_id: 'q2',
            text: 'Other',
            created_at: '2026-11-20T19:00:00.000Z',
            author: buildRawUser('di'),
            quoted_tweet: { tweet_id: '5' }
          }
        ];
      }
      if (actionSlug === 'getUserPosts') {
        rateLimited.userPosts += 1;
        if (rateLimited.userPosts === 1) return { fallbackErrorMessage: 'Rate limit' };
        return data.handle === 'promo'
          ? ['one', 'two', 'three'].map((name, index) => ({
              tweet_id: `p${index}`,
              created_at: '2026-11-19T10:00:00.000Z',
              is_retweet: true,
              retweeted_tweet: { text: `Introducing ${name}`, author: { handle: name } }
            }))
          : [{ tweet_id: 'own', text: 'My week', created_at: '2026-11-19T10:00:00.000Z' }];
      }
      if (integrationSlug === 'typesafe') {
        const state = data.state as { handle: string; recent_posts?: unknown };
        if ('reposts' in (data.state as object))
          return { answers: { launchPromoter: { noul: 0.1 } } };
        const score = options.buyerScores[state.handle];
        return {
          answers: {
            role: { choice: 'GTM or RevOps', confidence: 0.9 },
            potentialBuyer: { noul: score !== undefined ? score : 0.1 },
            genuineInterest: { noul: 0.8 }
          }
        };
      }
      if (integrationSlug === 'openAi') {
        const prompt = String(data.prompt);
        if (prompt.startsWith('Account:')) return { answer: { sellsTo: 'a CRM for agencies' } };
        return {
          answer: {
            items: [{ index: 0, said: 'Asked about pricing for small teams' }]
          }
        };
      }
      throw new Error(`Unexpected ${actionSlug}`);
    },
    runConnectorOnce: async () => ({}),
    runAutocomplete: async () => [],
    runTool: async () => ({}),
    getCreditsUsed: () => 1.5
  };
  return { runner, calls };
}

async function analyze(
  isDetailsBroken: boolean,
  onProgress?: (progress: ReadProgress) => void,
  sortCap = 500,
  sortMilliseconds = 480_000,
  shouldCheckPromoters = true,
  isQuotesBroken = false
) {
  const { runner, calls } = buildRunner({
    isDetailsBroken,
    isQuotesBroken,
    buyerScores: { ada: 0.92, promo: 0.8, cy: 0.55 }
  });
  const analysis = await analyzePost(
    {
      runner,
      waitForX: async () => {},
      sleep: async () => {},
      getNow: () => new Date('2026-11-21T00:00:00.000Z')
    },
    POST_ID,
    {
      sellsTo: null,
      shouldParaphrase: true,
      sortCap,
      sortMilliseconds,
      shouldCheckPromoters,
      onProgress
    }
  );
  return { analysis, calls };
}

describe('reading a post end to end, against a fake Cargo', () => {
  it('goes on without the quotes when X will not give them', async () => {
    const { analysis } = await analyze(false, undefined, 500, 480_000, true, true);

    expect(analysis.counts.engaged).toBeGreaterThan(0);
    expect(analysis.people.some((person) => person.handle === 'ada')).toBe(true);
  });

  it('stops sorting at the time budget and still counts everyone who engaged', async () => {
    const { analysis } = await analyze(false, undefined, 500, 0);

    expect(analysis.people).toHaveLength(0);
    expect(analysis.counts.engaged).toBeGreaterThan(0);
  });

  it('reads the post from the comments when getPostDetails fails', async () => {
    const { analysis, calls } = await analyze(true);
    expect(analysis.post.viewCount).toBe(1000);
    expect(calls.filter((call) => call.action === 'x.getPostComments')).toHaveLength(2);
  });

  it('keeps real engagers, sorts them, and sets aside a weekly launch booster', async () => {
    const { analysis } = await analyze(false);
    expect(analysis.people.map((person) => person.handle).sort()).toEqual(['ada', 'cy', 'promo']);
    expect(analysis.sellsTo).toBe('a CRM for agencies');
    const promo = analysis.people.find((person) => person.handle === 'promo');
    expect(promo !== undefined ? promo.promoter.reason : '').toBe(
      'Promoted 3 different launches this week'
    );
    expect(analysis.breakdown.couldBuy).toBe(1);
    expect(analysis.creditsUsed).toBe(1.5);
  });

  it('checks likely buyers only, and retries a rate-limited post read', async () => {
    const { calls } = await analyze(false);
    const checked = calls
      .filter((call) => call.action === 'x.getUserPosts')
      .map((call) => call.data.handle);
    expect(checked.filter((handle, index) => checked.indexOf(handle) === index).sort()).toEqual([
      'ada',
      'cy',
      'promo'
    ]);
    expect(checked).toHaveLength(4);
  });

  it('skips the promoter check when asked, so nobody is set aside as a promoter', async () => {
    const { analysis, calls } = await analyze(false, undefined, 500, 480_000, false);
    expect(calls.filter((call) => call.action === 'x.getUserPosts')).toHaveLength(0);
    const promo = analysis.people.find((person) => person.handle === 'promo');
    expect(promo !== undefined ? promo.isBuyer : false).toBe(true);
    expect(analysis.breakdown.couldBuy).toBe(2);
  });

  it('writes a paraphrase for the public rows, never their words or name', async () => {
    const { analysis } = await analyze(false);
    expect(analysis.previews).toEqual([
      { role: 'GTM and RevOps', kind: 'reply', said: 'Asked about pricing for small teams' }
    ]);
    expect(JSON.stringify(analysis.previews)).not.toContain('Ada');
  });

  it('counts everyone who engaged but sorts only up to the cap, people who wrote first', async () => {
    const { analysis } = await analyze(false, undefined, 2);
    expect(analysis.counts.engaged).toBe(3);
    expect(analysis.counts.people).toBe(2);
    expect(
      analysis.people.every((person) =>
        person.engagements.some((engagement) => engagement.text !== '')
      )
    ).toBe(true);
  });

  it('reports progress through every stage', async () => {
    const stages: string[] = [];
    await analyze(false, (progress) => stages.push(progress.stage));
    expect(stages.filter((stage, index) => stages.indexOf(stage) === index)).toEqual([
      'collecting',
      'sorting',
      'checking',
      'answer'
    ]);
  });
});
