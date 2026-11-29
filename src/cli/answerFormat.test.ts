import { describe, expect, it } from 'vitest';
import { buildBoard, getPostPeople } from '../lib/board';
import { buildPerson } from '../lib/testFixtures';
import type { JudgedPerson, PostAnalysis } from '../types';
import { buildJSONAnswer, buildMarkdownAnswer } from './answerFormat';

const now = Date.parse('2026-11-22T10:00:00.000Z');

function buildAnalysis(people: JudgedPerson[]): PostAnalysis {
  return {
    post: {
      postID: '100',
      text: 'We launched | today',
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 3,
      repostCount: 2,
      quoteCount: 0,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: ''
    },
    counts: { reposts: 2, replies: 3, quotes: 0, engaged: 9, people: 5 },
    breakdown: { couldBuy: 2, creators: 1, engineers: 0, botsAndPromoters: 1, others: 1 },
    previews: [],
    sellsTo: 'a CRM for small agencies',
    judgedAt: '2026-11-21T12:00:00.000Z',
    people,
    creditsUsed: 0.11
  };
}

const asker = buildPerson('asker', {
  name: 'Ada | Ops',
  engagements: [
    { kind: 'reply', postID: 'r1', text: 'How does it\nprice?', at: '2026-11-21T10:00:00.000Z' }
  ]
});
const reposter = buildPerson('reposter', {
  title: '',
  judgement: { role: 'executive', roleConfidence: 0.9, buyerScore: 0.8, genuineInterest: 0.2 },
  engagements: [{ kind: 'repost', postID: '', text: '', at: '2026-11-21T09:00:00.000Z' }]
});

function getPeople(analysis: PostAnalysis) {
  return getPostPeople(buildBoard([analysis], now), analysis.post.postID);
}

describe('buildMarkdownAnswer', () => {
  const analysis = buildAnalysis([asker, reposter]);

  it('lists buyers warmest first, with what they said or how they engaged', () => {
    const markdown = buildMarkdownAnswer({
      analysis,
      people: getPeople(analysis),
      topCount: 20,
      csvPath: 'lurka-100.csv',
      notes: []
    });
    expect(markdown).toContain(
      '**9 engaged, 5 sorted, 2 could buy.** Sorted for: CRM for small agencies. 0.1 credits used.'
    );
    expect(markdown).toContain('Sorted the 5 most engaged of 9');
    const rows = markdown
      .split('\n')
      .filter((line) => line.startsWith('| 1 ') || line.startsWith('| 2 '));
    expect(rows).toEqual([
      expect.stringContaining(
        '| 1 | @asker (Ada \\| Ops) | RevOps lead |  | "How does it price?" |'
      ),
      expect.stringContaining(
        '| 2 | @reposter (reposter Sample) | B2B owner or exec |  | Reposted |'
      )
    ]);
    expect(markdown).toContain(
      'The rest: 1 creator, 1 bots and paid promoters set aside, 1 other.'
    );
    expect(markdown).toContain('Next, try:');
    expect(markdown).not.toContain('lurka-100.csv');
  });

  it('points to the CSV for the buyers past the table', () => {
    const markdown = buildMarkdownAnswer({
      analysis,
      people: getPeople(analysis),
      topCount: 1,
      csvPath: 'lurka-100.csv',
      notes: ['Public answer to share: https://lurka.example/p/100']
    });
    expect(markdown).toContain('The other 1 are in lurka-100.csv.');
    expect(markdown).not.toContain('@reposter');
    expect(markdown).toContain('Public answer to share: https://lurka.example/p/100');
  });

  it('says so when nobody could buy', () => {
    const empty = buildAnalysis([]);
    const markdown = buildMarkdownAnswer({
      analysis: empty,
      people: [],
      topCount: 20,
      csvPath: null,
      notes: []
    });
    expect(markdown).toContain('Nobody who engaged reads as a buyer for what you sell.');
  });

  it('adds a work email column once an email was found', () => {
    const withEmail = buildAnalysis([
      { ...asker, email: 'ada@acme.example', emailStatus: 'found' },
      reposter
    ]);
    const markdown = buildMarkdownAnswer({
      analysis: withEmail,
      people: getPeople(withEmail),
      topCount: 20,
      csvPath: null,
      notes: []
    });
    expect(markdown).toContain('| Warmth | Work email |');
    expect(markdown).toContain('ada@acme.example');
  });
});

describe('buildJSONAnswer', () => {
  it('prints every buyer with their words, warmth and reasons', () => {
    const analysis = buildAnalysis([asker, reposter]);
    const answer = JSON.parse(buildJSONAnswer(analysis, getPeople(analysis), ['A note']));
    expect(answer.counts).toEqual(analysis.counts);
    expect(answer.postURL).toBe('https://x.com/launcher/status/100');
    expect(answer.buyers).toHaveLength(2);
    expect(answer.buyers[0]).toMatchObject({
      handle: 'asker',
      url: 'https://x.com/asker',
      engagement: 'Replied',
      said: 'How does it\nprice?',
      email: ''
    });
    expect(answer.buyers[0].warmth).toBeGreaterThan(answer.buyers[1].warmth);
    expect(answer.notes).toEqual(['A note']);
    expect(answer.next).toHaveLength(3);
  });
});
