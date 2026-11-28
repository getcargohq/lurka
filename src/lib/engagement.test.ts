import { describe, expect, it } from 'vitest';
import type { XPost, XUser, XWrittenPost } from '../types';
import { collectEngagers, keepQuotes, keepReplies } from './engagement';
import { readWrittenPost, readXPost, readXUser } from './xParsing';

function buildUser(handle: string): XUser {
  return readXUser({ user_id: `id-${handle}`, handle, name: handle, bio: '', followers_count: 10 });
}

const post: XPost = readXPost({
  tweet_id: '100',
  text: 'We launched',
  created_at: '2026-11-20T16:00:00.000Z',
  retweet_count: 2,
  reply_count: 3,
  quote_count: 2,
  view_count: 1000,
  author: { handle: 'Launcher', name: 'Launcher' }
});

function buildWritten(handle: string, createdAt: string, quotedID = ''): XWrittenPost {
  return readWrittenPost({
    tweet_id: `${handle}-${createdAt}`,
    text: `from ${handle}`,
    created_at: createdAt,
    author: handle !== '' ? { handle } : {},
    quoted_tweet: quotedID !== '' ? { tweet_id: quotedID } : undefined
  });
}

describe('the replies filter', () => {
  it('keeps replies with an author written at or after the post, and drops older posts', () => {
    const replies = [
      buildWritten('ada', '2026-11-20T16:05:00.000Z'),
      buildWritten('old', '2026-11-01T09:00:00.000Z'),
      buildWritten('', '2026-11-21T09:00:00.000Z'),
      buildWritten('same', '2026-11-20T16:00:00.000Z'),
      buildWritten('undated', 'not a date')
    ];

    expect(keepReplies(replies, post).map((reply) => reply.author.handle)).toEqual(['ada', 'same']);
  });
});

describe('the quotes filter', () => {
  it('keeps only quotes of this post', () => {
    const quotes = [
      buildWritten('ada', '2026-11-21T09:00:00.000Z', '100'),
      buildWritten('noise', '2026-11-21T09:00:00.000Z', '999'),
      buildWritten('none', '2026-11-21T09:00:00.000Z')
    ];

    expect(keepQuotes(quotes, '100').map((quote) => quote.author.handle)).toEqual(['ada']);
  });
});

describe('collecting the people who engaged', () => {
  it('dedupes by lowercased handle, merging how they engaged and what they wrote', () => {
    const people = collectEngagers({
      post,
      reposters: [buildUser('Ada')],
      replies: [buildWritten('ada', '2026-11-20T17:00:00.000Z')],
      quotes: [buildWritten('ADA', '2026-11-20T18:00:00.000Z', '100')]
    });

    expect(people).toHaveLength(1);
    expect(people[0].engagements).toEqual(['repost', 'reply', 'quote']);
    expect(people[0].texts).toEqual(['from ada', 'from ADA']);
  });

  it('leaves out the post author, however their handle is written', () => {
    const people = collectEngagers({
      post,
      reposters: [buildUser('launcher'), buildUser('ada')],
      replies: [buildWritten('@LAUNCHER', '2026-11-20T17:00:00.000Z')],
      quotes: []
    });

    expect(people.map((person) => person.user.handle)).toEqual(['ada']);
  });

  it('stops at the cap, keeping the first people read', () => {
    const reposters = Array.from({ length: 520 }, (_, index) => buildUser(`person${index}`));
    const people = collectEngagers({ post, reposters, replies: [], quotes: [] });

    expect(people).toHaveLength(500);
    expect(people[499].user.handle).toBe('person499');
    expect(collectEngagers({ post, reposters, replies: [], quotes: [] }, 3)).toHaveLength(3);
  });

  it('keeps at most three texts per person', () => {
    const replies = ['17', '18', '19', '20'].map((hour) =>
      buildWritten('ada', `2026-11-20T${hour}:00:00.000Z`)
    );
    const people = collectEngagers({ post, reposters: [], replies, quotes: [] });

    expect(people[0].texts).toHaveLength(3);
  });
});
