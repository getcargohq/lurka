import { describe, expect, it } from 'vitest';
import type { BuyerPreview, JudgedPerson } from '../types';
import { buildPeopleCSV } from './csv';
import {
  buildSummary,
  countBreakdown,
  describeSampleBrief,
  describeSellsTo,
  rankBuyers,
  toSummary
} from './summary';
import { buildPerson, getAt, SAMPLE_POST } from './testFixtures';

/** The buyer previews a public answer shows for these people and paraphrases. */
function getPreviews(buyers: JudgedPerson[], paraphrases: string[]): BuyerPreview[] {
  return buildSummary({
    post: SAMPLE_POST,
    repostCount: 0,
    replyCount: buyers.length,
    quoteCount: 0,
    people: buyers,
    engagedCount: buyers.length,
    paraphrases,
    sellsTo: 'a CRM',
    judgedAt: new Date(0)
  }).previews;
}

function getPreviewRole(person: JudgedPerson): string {
  return getAt(getPreviews([person], []), 0).role;
}

const PEOPLE = [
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
    expect(countBreakdown(PEOPLE)).toEqual({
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
    const preview = getAt(getPreviews([buildPerson('ada')], ['Asked about pricing']), 0);
    expect(preview).toEqual({ role: 'RevOps lead', kind: 'reply', said: 'Asked about pricing' });
    const fallback = getAt(getPreviews([buildPerson('ada')], []), 0);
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
      breakdown: countBreakdown(PEOPLE),
      previews: [],
      sellsTo: 'a CRM',
      judgedAt: '',
      people: PEOPLE,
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
    expect(getAt(csv.split('\n'), 1).startsWith('"\'=HYPERLINK(""x"")"')).toBe(true);
  });
});

describe('the role a buyer preview shows', () => {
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
