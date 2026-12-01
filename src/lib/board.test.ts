import { describe, expect, it } from 'vitest';
import type { PostAnalysis } from '../types';
import {
  buildBoard,
  checkMatchesSearch,
  describeCompanySource,
  getNewestSummary,
  getPostPeople,
  getPostsStats
} from './board';
import { buildPerson, getAt } from './testFixtures';

const NOW = Date.parse('2026-11-27T12:00:00.000Z');

function buildAnalysis(
  postID: string,
  judgedAt: string,
  people: PostAnalysis['people']
): PostAnalysis {
  return {
    post: {
      postID,
      text: `Post ${postID}`,
      createdAt: judgedAt,
      viewCount: 1000,
      replyCount: 1,
      repostCount: 1,
      quoteCount: 0,
      authorHandle: 'user',
      authorName: 'User',
      authorImageURL: ''
    },
    counts: { reposts: 1, replies: 1, quotes: 0, engaged: 10, people: 10 },
    breakdown: {
      couldBuy: people.length,
      creators: 0,
      engineers: 0,
      botsAndPromoters: 0,
      others: 0
    },
    previews: [],
    sellsTo: 'a CRM',
    judgedAt,
    people,
    creditsUsed: 0
  };
}

const NORTHFOLD = { name: '@northfold', key: 'northfold', domain: '', source: 'bio' as const };

const BOARD = buildBoard(
  [
    buildAnalysis('1', '2026-11-20T10:00:00.000Z', [
      buildPerson('ada', { company: NORTHFOLD, emailStatus: 'notFound' }),
      buildPerson('ben', { emailStatus: 'found', email: 'ben@example.com' }),
      buildPerson('quiet', { isBuyer: false })
    ]),
    buildAnalysis('2', '2026-11-25T10:00:00.000Z', [
      buildPerson('Ada', {
        company: null,
        emailStatus: 'pending',
        engagements: [
          { kind: 'quote', postID: 'q', text: 'Trying it', at: '2026-11-26T10:00:00.000Z' }
        ]
      })
    ])
  ],
  NOW
);

describe('the board', () => {
  it('is one entry per person across posts, buyers only, warmest first', () => {
    expect(BOARD.people.map((person) => person.handle)).toEqual(['Ada', 'ben']);
    const ada = getAt(BOARD.people, 0);
    expect(ada.postIDs).toEqual(['2', '1']);
    expect(ada.engagements.map((engagement) => engagement.kind)).toEqual(['quote', 'reply']);
    expect(ada.warmth).toBeGreaterThan(getAt(BOARD.people, 1).warmth);
  });

  it('keeps the best email news and the company named on any post', () => {
    const ada = getAt(BOARD.people, 0);
    const ben = getAt(BOARD.people, 1);
    expect(ada.emailStatus).toBe('pending');
    expect(ben.email).toBe('ben@example.com');
    expect(ada.company).toEqual(NORTHFOLD);
    expect(BOARD.companies.map((group) => group.name)).toEqual(['@northfold']);
    expect(BOARD.withoutCompanyCount).toBe(1);
    expect(describeCompanySource(getAt(BOARD.companies, 0))).toBe('named in a bio');
  });

  it('counts the figures the People page shows', () => {
    expect(BOARD.stats).toEqual({ couldBuy: 2, cameBack: 1, companiesNamed: 1, workEmails: 1 });
    expect(getPostPeople(BOARD, '1').map((person) => person.handle)).toEqual(['Ada', 'ben']);
  });

  it('says why someone could buy in three lines', () => {
    expect(getAt(BOARD.people, 0).reasons).toEqual([
      'Reads as GTM or RevOps',
      'Names @northfold in the bio',
      'Asked a question and engaged with 2 of your posts'
    ]);
  });

  it('searches names, handles, bios and companies', () => {
    expect(checkMatchesSearch(getAt(BOARD.people, 0), 'NORTHFOLD')).toBe(true);
    expect(checkMatchesSearch(getAt(BOARD.people, 1), 'northfold')).toBe(false);
  });

  it('works out the posts figures', () => {
    const stats = getPostsStats([
      {
        post: buildAnalysis('1', '2026-11-20T10:00:00.000Z', []).post,
        buyerCount: 5,
        peopleCount: 10,
        engagedCount: 10,
        sellsTo: '',
        judgedAt: ''
      },
      {
        post: buildAnalysis('2', '2026-11-24T10:00:00.000Z', []).post,
        buyerCount: 1,
        peopleCount: 10,
        engagedCount: 10,
        sellsTo: '',
        judgedAt: ''
      }
    ]);
    expect(stats).toEqual({
      postsChecked: 2,
      bestPost: { buyerCount: 5, createdAt: '2026-11-20T10:00:00.000Z' },
      averageShare: 0.3,
      views: 2000
    });
  });
});

describe('getNewestSummary', () => {
  it('picks the most recently read answer, or none', () => {
    const older = buildAnalysis('1', '2026-11-25T12:00:00.000Z', []);
    const newer = buildAnalysis('2', '2026-11-27T09:00:00.000Z', []);
    expect(getNewestSummary([older, newer])).toBe(newer);
    expect(getNewestSummary([newer, older])).toBe(newer);
    expect(getNewestSummary([])).toBeNull();
  });
});
