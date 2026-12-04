import { describe, expect, it } from 'vitest';
import {
  collectEngagers,
  getListLimit,
  getWrittenTexts,
  keepQuotes,
  keepReplies
} from './engagement';
import { parseRecords } from './records';
import { buildUser, buildWritten, getAt, SAMPLE_POST } from './testFixtures';
import { findPostInComments, parseXPost } from './xParsing';

describe('replies and quotes to keep', () => {
  it('drops the post itself, replies older than the post and replies with no author', () => {
    const replies = [
      buildWritten('ben', SAMPLE_POST.postID, SAMPLE_POST.createdAt),
      buildWritten('ada', 'r1', '2026-11-20T17:00:00.000Z'),
      buildWritten('old', 'r2', '2026-10-01T00:00:00.000Z'),
      buildWritten('', 'r3', '2026-11-21T00:00:00.000Z')
    ];
    expect(keepReplies(replies, SAMPLE_POST).map((reply) => reply.author.handle)).toEqual(['ada']);
  });

  it('keeps only quotes of this post', () => {
    const quotes = [
      buildWritten('cy', 'q1', '2026-11-21T00:00:00.000Z', { quoted_tweet: { tweet_id: '100' } }),
      buildWritten('di', 'q2', '2026-11-21T00:00:00.000Z', { quoted_tweet: { tweet_id: '999' } })
    ];
    expect(keepQuotes(quotes, '100').map((quote) => quote.author.handle)).toEqual(['cy']);
  });
});

describe('people who engaged', () => {
  it('dedupes by handle in any case, keeps every engagement and drops the author', () => {
    const people = collectEngagers({
      post: SAMPLE_POST,
      reposters: [buildUser('Ada'), buildUser('launcher')],
      reactors: [],
      comments: [],
      replies: [buildWritten('ada', 'r1', '2026-11-20T17:00:00.000Z')],
      quotes: [buildWritten('ben', 'q1', '2026-11-20T18:00:00.000Z')]
    });
    expect(people.map((person) => person.user.handle)).toEqual(['ada', 'ben']);
    expect(getAt(people, 0).engagements.map((engagement) => engagement.kind)).toEqual([
      'reply',
      'repost'
    ]);
    expect(getAt(getAt(people, 0).engagements, 0).postID).toBe('r1');
  });

  it('stops at the cap, keeping people who wrote something before reposters', () => {
    const people = collectEngagers(
      {
        post: SAMPLE_POST,
        reposters: [buildUser('a'), buildUser('b'), buildUser('c')],
        reactors: [],
        comments: [],
        replies: [buildWritten('writer', 'r1', '2026-11-20T17:00:00.000Z')],
        quotes: [buildWritten('quoter', 'q1', '2026-11-20T18:00:00.000Z')]
      },
      3
    );
    expect(people.map((person) => person.user.handle)).toEqual(['writer', 'quoter', 'a']);
  });

  it('gives Jev at most three things someone wrote', () => {
    const texts = getWrittenTexts(
      ['one', '', 'two', 'three', 'four'].map((text) => ({
        kind: 'reply',
        postID: '',
        text,
        at: ''
      }))
    );
    expect(texts).toEqual(['one', 'two', 'three']);
  });

  it('asks X for a little more than its count, never past 5,000', () => {
    expect(getListLimit(0)).toBe(20);
    expect(getListLimit(100)).toBe(150);
    expect(getListLimit(1_111)).toBe(1_464);
    expect(getListLimit(10_000)).toBe(5_000);
  });
});

describe('reading the post when getPostDetails fails', () => {
  it('finds the post as the first item of getPostComments, never a reply', () => {
    const comments = parseRecords([
      { tweet_id: '100', text: 'We launched', reply_count: 3, author: { handle: 'launcher' } },
      { tweet_id: 'r1', text: 'Nice', author: { handle: 'ada' } }
    ]);
    const post = findPostInComments(comments, '100');
    expect(post !== null ? post.author.handle : '').toBe('launcher');
    expect(findPostInComments(comments.slice(1), '100')).toBeNull();
  });

  it('reads odd shapes as empty rather than failing', () => {
    expect(parseRecords({ fallbackErrorMessage: 'rate limited' })).toEqual([]);
    expect(parseXPost(null).postID).toBe('');
    expect(parseXPost({ tweet_id: 7, view_count: '12' }).viewCount).toBe(12);
  });
});
