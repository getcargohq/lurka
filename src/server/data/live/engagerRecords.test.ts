import { describe, expect, it } from 'vitest';
import { buildPerson } from '../../../lib/testFixtures';
import type { PostAnalysis } from '../../../types';
import { engagerColumns } from './engagerColumns';
import { buildEngagerRow, groupReadsForQueries, parseEngagerRow } from './engagerRecords';

function buildAnalysis(): PostAnalysis {
  return {
    post: {
      postID: '100',
      text: 'We launched',
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 3,
      repostCount: 2,
      quoteCount: 1,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: 'https://images.example/launcher.png'
    },
    counts: { reposts: 2, replies: 3, quotes: 1, engaged: 40, people: 1 },
    breakdown: { couldBuy: 1, creators: 0, engineers: 0, botsAndPromoters: 0, others: 0 },
    previews: [],
    sellsTo: 'a CRM for small agencies',
    judgedAt: '2026-11-21T12:00:00.000Z',
    people: [buildPerson('asker')],
    creditsUsed: 0
  };
}

describe('buildEngagerRow', () => {
  it('carries the post, the read and where it was saved from on the row', () => {
    const analysis = buildAnalysis();

    expect(buildEngagerRow(analysis, analysis.people[0], 'cli')).toEqual(
      expect.objectContaining({
        post_id: '100',
        handle: 'asker',
        judged_at: '2026-11-21T12:00:00.000Z',
        post_text: 'We launched',
        post_created_at: '2026-11-20T16:00:00.000Z',
        post_view_count: 1000,
        post_reply_count: 3,
        post_repost_count: 2,
        post_quote_count: 1,
        post_author_handle: 'launcher',
        post_author_name: 'Launcher',
        post_author_image_url: 'https://images.example/launcher.png',
        engaged_count: 40,
        sells_to: 'a CRM for small agencies',
        source: 'cli'
      })
    );
  });
});

describe('parseEngagerRow', () => {
  it('reads a person back from a row written with the post columns', () => {
    const analysis = buildAnalysis();
    const row = buildEngagerRow(analysis, analysis.people[0], 'app');

    expect(parseEngagerRow(row)).toEqual(
      expect.objectContaining({ handle: 'asker', title: 'RevOps lead', isBuyer: true })
    );
  });

  it('still reads a row saved before the model carried the post', () => {
    const analysis = buildAnalysis();
    const row: Record<string, unknown> = buildEngagerRow(analysis, analysis.people[0], 'app');
    const oldSlugs = engagerColumns
      .slice(0, engagerColumns.findIndex((column) => column.slug === 'judged_at') + 1)
      .map((column) => column.slug as string);
    const oldRow = Object.fromEntries(oldSlugs.map((slug) => [slug, row[slug]]));

    expect(parseEngagerRow(oldRow)).toEqual(
      expect.objectContaining({ handle: 'asker', isBuyer: true })
    );
  });
});

describe('groupReadsForQueries', () => {
  it('keeps reads in one query until their rows would pass the limit', () => {
    const reads = [
      { postID: '1', peopleCount: 400 },
      { postID: '2', peopleCount: 500 },
      { postID: '3', peopleCount: 300 },
      { postID: '4', peopleCount: 2000 }
    ];

    expect(
      groupReadsForQueries(reads, 1000).map((group) => group.map((read) => read.postID))
    ).toEqual([['1', '2'], ['3'], ['4']]);
  });
});
