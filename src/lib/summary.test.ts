import { describe, expect, it } from 'vitest';
import { buildCrowd } from './crowd';
import { buildPeopleCSV } from './csv';
import {
  buildPreviews,
  countBreakdown,
  describeSampleBrief,
  describeSellsTo,
  getPreviewRole,
  rankBuyers,
  toSummary
} from './summary';
import { buildPerson } from './testFixtures';

const people = [
  buildPerson('ada'),
  buildPerson('ben', {
    isBuyer: false,
    judgement: { role: 'creator', roleConfidence: 1, buyerScore: 0.1, genuineInterest: 0 }
  }),
  buildPerson('cy', {
    isBuyer: false,
    judgement: { role: 'engineer', roleConfidence: 1, buyerScore: 0.2, genuineInterest: 0 }
  }),
  buildPerson('di', {
    isBuyer: false,
    judgement: { role: 'bot', roleConfidence: 1, buyerScore: 0, genuineInterest: 0 }
  }),
  buildPerson('ed', {
    isBuyer: false,
    promoter: {
      wasChecked: true,
      isSetAside: true,
      reason: 'Promoted 4 different launches this week',
      originalPostCount: 2,
      repostCount: 18,
      launchesBoostedThisWeek: 4
    }
  }),
  buildPerson('fy', {
    isBuyer: false,
    judgement: { role: 'executive', roleConfidence: 1, buyerScore: 0.4, genuineInterest: 0 }
  })
];

describe('the public summary', () => {
  it('puts everyone in one group, adding up to everyone', () => {
    expect(countBreakdown(people)).toEqual({
      couldBuy: 1,
      creators: 1,
      engineers: 1,
      botsAndPromoters: 2,
      others: 1
    });
  });

  it('ranks buyers by what they wrote, then interest, then fit', () => {
    const quiet = buildPerson('quiet', {
      engagements: [{ kind: 'repost', postID: '', text: '', at: '' }]
    });
    expect(rankBuyers([quiet, buildPerson('loud')]).map((person) => person.handle)).toEqual([
      'loud',
      'quiet'
    ]);
  });

  it('previews buyers with a role and a paraphrase, never a name, a handle or their words', () => {
    const [preview] = buildPreviews([buildPerson('ada')], ['Asked about pricing']);
    expect(preview).toEqual({ role: 'RevOps lead', kind: 'reply', said: 'Asked about pricing' });
    const [fallback] = buildPreviews([buildPerson('ada')], []);
    expect(fallback.said).toBe('Asked a question');
    expect(JSON.stringify([preview, fallback])).not.toContain('ada');
  });

  it('keeps the people out of what a public page gets', () => {
    const analysis = {
      post: {
        postID: '1',
        text: '',
        createdAt: '',
        viewCount: 0,
        replyCount: 0,
        repostCount: 0,
        quoteCount: 0,
        authorHandle: 'launcher',
        authorName: '',
        authorImageURL: ''
      },
      counts: { reposts: 0, replies: 1, quotes: 0, engaged: 6, people: 6 },
      breakdown: countBreakdown(people),
      previews: [],
      sellsTo: 'a CRM',
      judgedAt: '',
      people,
      creditsUsed: 2
    };
    const summary = toSummary(analysis);
    expect(Object.keys(summary)).not.toContain('people');
    expect(JSON.stringify(summary)).not.toContain('Sample');
  });

  it('says who buyers were sorted for without the article', () => {
    expect(describeSellsTo('a sales tool for agencies')).toBe('Sales tool for agencies');
  });
});

describe('describeSampleBrief', () => {
  it('names the sample when only the most engaged were sorted', () => {
    const counts = { reposts: 0, replies: 0, quotes: 0, engaged: 4753, people: 500 };
    expect(describeSampleBrief(counts)).toBe('the 500 most engaged, writers first');
  });

  it('says nothing when everyone was sorted', () => {
    const counts = { reposts: 0, replies: 0, quotes: 0, engaged: 121, people: 121 };
    expect(describeSampleBrief(counts)).toBeNull();
  });
});

describe('the crowd', () => {
  const breakdown = { couldBuy: 20, creators: 43, engineers: 19, botsAndPromoters: 21, others: 18 };

  it('draws a fixed number of dots with buyers in proportion and spread out', () => {
    const dots = buildCrowd(breakdown);
    expect(dots).toHaveLength(120);
    expect(dots.filter((dot) => dot === 'buyer')).toHaveLength(20);
    expect(dots.filter((dot) => dot === 'setAside')).toHaveLength(21);
    expect(dots.slice(0, 12).includes('buyer')).toBe(true);
  });

  it('leaves the unread part as outlines while a post is read', () => {
    expect(buildCrowd(breakdown, 0.5).filter((dot) => dot === 'unread')).toHaveLength(60);
    expect(buildCrowd({ ...breakdown, couldBuy: 1, creators: 5000 }).includes('buyer')).toBe(true);
  });
});

describe('the spreadsheet', () => {
  it('keeps cells from running as formulas', () => {
    const csv = buildPeopleCSV(
      [
        {
          handle: 'ada',
          name: '=HYPERLINK("x")',
          bio: '',
          title: '',
          role: 'gtm',
          company: null,
          website: '',
          profileImageURL: '',
          followersCount: 1,
          email: '',
          emailStatus: 'notEligible',
          phone: '',
          phoneStatus: 'notLooked',
          warmth: 50,
          engagements: [],
          postIDs: ['1'],
          reasons: []
        }
      ],
      null
    );
    expect(csv.split('\n')[1].startsWith('"\'=HYPERLINK(""x"")"')).toBe(true);
  });
});

describe('getPreviewRole', () => {
  const judgement = { roleConfidence: 0.9, buyerScore: 0.9, genuineInterest: 0.8 };

  it('keeps a buyer role as it is', () => {
    expect(getPreviewRole(buildPerson('a', { title: 'RevOps lead' }))).toBe('RevOps lead');
  });

  it('never calls a buyer by a group like Engineers', () => {
    const person = buildPerson('b', {
      title: 'building cool stuff at @acme',
      judgement: { ...judgement, role: 'engineer' }
    });
    expect(getPreviewRole(person)).toBe('Works at a matching company');
  });
});
