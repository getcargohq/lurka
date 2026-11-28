import { describe, expect, it, vi } from 'vitest';
import { analyzePost } from './analyzePost';
import type { ActionRunner } from './pipeline.types';

vi.mock('server-only', () => ({}));

const postID = '100';

function user(handle: string, followers = 100) {
  return {
    user_id: `id-${handle}`,
    handle,
    name: `${handle} Person`,
    bio: `Founder @${handle}co`,
    followers_count: followers
  };
}

/** Shaped as the CLI returned them on 2026-11-27: arrays for lists, an object for Jev. */
function buildRunner(buyerScores: Record<string, number>, promoters: string[]): ActionRunner {
  let rateLimitedOnce = false;
  return {
    runConnector: async (integrationSlug, actionSlug, data) => {
      if (actionSlug === 'getPostDetails') {
        return {
          tweet_id: postID,
          text: 'We launched',
          created_at: '2026-11-20T16:00:00.000Z',
          like_count: 50,
          retweet_count: 2,
          reply_count: 3,
          quote_count: 2,
          view_count: 1000,
          author: user('launcher')
        };
      }
      if (actionSlug === 'getRetweeters') return [user('ada'), user('launcher')];
      if (actionSlug === 'getPostComments') {
        return [
          {
            tweet_id: 'r1',
            text: 'How does it price?',
            created_at: '2026-11-20T17:00:00.000Z',
            author: user('ben')
          },
          {
            tweet_id: 'r2',
            text: 'old',
            created_at: '2026-10-01T00:00:00.000Z',
            author: user('old')
          },
          {
            tweet_id: 'r3',
            text: 'Wow',
            created_at: '2026-11-20T18:00:00.000Z',
            author: user('rex', 30_000)
          }
        ];
      }
      if (actionSlug === 'getQuoteTweets') {
        return [
          {
            tweet_id: 'q1',
            text: 'Nice',
            created_at: '2026-11-21T00:00:00.000Z',
            author: user('cy'),
            quoted_tweet: { tweet_id: postID }
          },
          {
            tweet_id: 'q2',
            text: 'Other',
            created_at: '2026-11-21T00:00:00.000Z',
            author: user('noise'),
            quoted_tweet: { tweet_id: '999' }
          }
        ];
      }
      if (actionSlug === 'getUserPosts') {
        if (rateLimitedOnce === false) {
          rateLimitedOnce = true;
          return { fallbackErrorMessage: 'Rate limited' };
        }
        return [
          {
            tweet_id: 'p',
            text: 'Go try this launch',
            created_at: '2026-11-19T00:00:00.000Z',
            author: user('x')
          }
        ];
      }
      if (integrationSlug === 'openAi') return { answer: { sellsTo: 'a CRM for agencies' } };
      if (integrationSlug === 'typesafe') {
        const state = data.state as { handle: string };
        if ('recent_posts' in state) {
          return {
            answers: { launchPromoter: { noul: promoters.includes(state.handle) ? 0.42 : 0.1 } }
          };
        }
        return {
          answers: {
            role: { choice: 'B2B founder or exec', confidence: 0.9 },
            potentialBuyer: {
              noul: buyerScores[state.handle] !== undefined ? buyerScores[state.handle] : 0
            },
            genuineInterest: { noul: 0.2 }
          }
        };
      }
      throw new Error(`Unexpected ${integrationSlug}.${actionSlug}`);
    },
    runTool: async () => ({ action: { email: 'ada@adaco.example' } })
  };
}

describe('reading and judging one post', () => {
  it('filters, judges, sets aside promoters and counts the buyers', async () => {
    const analysis = await analyzePost(
      {
        runner: buildRunner({ ada: 0.9, ben: 0.75, rex: 0.95, cy: 0.3 }, ['rex']),
        waitForX: async () => {},
        sleep: async () => {}
      },
      postID,
      { sellsTo: 'a CRM', shouldEnrich: false, getNow: () => new Date('2026-11-27T10:00:00.000Z') }
    );

    expect(analysis.counts).toEqual({ reposts: 2, replies: 2, quotes: 1, people: 4 });
    expect(analysis.people.map((person) => person.handle)).toEqual(['ada', 'ben', 'rex', 'cy']);
    expect(analysis.buyerCount).toBe(2);
    expect(analysis.setAsideCount).toBe(1);
    const rex = analysis.people.find((person) => person.handle === 'rex');
    expect(rex !== undefined ? rex.promoter.isSetAside : false).toBe(true);
    expect(analysis.people.every((person) => person.email === null)).toBe(true);
  });

  it('finds buyers’ work emails only when asked to enrich', async () => {
    const analysis = await analyzePost(
      { runner: buildRunner({ ada: 0.9 }, []), waitForX: async () => {}, sleep: async () => {} },
      postID,
      { sellsTo: 'a CRM', shouldEnrich: true, getNow: () => new Date() }
    );
    const emails = analysis.people.map((person) => [person.handle, person.email]);

    expect(emails).toContainEqual(['ada', null]);
  });

  it('infers who the author sells to when nobody said, and judges against it', async () => {
    const runner = buildRunner({ ada: 0.9 }, []);
    const asked: string[] = [];
    const progress: string[] = [];
    const analysis = await analyzePost(
      {
        runner: {
          ...runner,
          runConnector: async (integrationSlug, actionSlug, data) => {
            const questions = data.questions as { id: string; instructions: string }[] | undefined;
            if (questions !== undefined && questions[1] !== undefined)
              asked.push(questions[1].instructions);
            return runner.runConnector(integrationSlug, actionSlug, data);
          }
        },
        waitForX: async () => {},
        sleep: async () => {}
      },
      postID,
      {
        sellsTo: null,
        shouldEnrich: false,
        getNow: () => new Date(),
        onProgress: (step) => progress.push(step.stage)
      }
    );

    expect(analysis.sellsTo).toBe('a CRM for agencies');
    expect(asked[0]).toContain('push their company to buy, a CRM for agencies?');
    expect(progress.slice(0, 2)).toEqual(['post', 'people']);
    expect(progress[progress.length - 1]).toBe('judging');
  });
});
