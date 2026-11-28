import type { EngagementKind, Engager, XPost, XUser, XWrittenPost } from '../types';
import { normalizeHandle } from './xParsing';

/** The most people one post is judged for: past it, the cost grows and the answer does not. */
export const peopleCap = 500;

/** How many texts per person go to Jev. */
export const textsPerPerson = 3;

function readTime(date: string): number {
  const time = new Date(date).getTime();
  return Number.isNaN(time) === true ? Number.NaN : time;
}

/**
 * Replies to keep. `getPostComments` also returns some older posts that are not replies to
 * this one, so a reply needs an author and a date no earlier than the post's own.
 */
export function keepReplies(replies: XWrittenPost[], post: XPost): XWrittenPost[] {
  const postTime = readTime(post.createdAt);
  return replies.filter((reply) => {
    if (reply.author.handle === '') return false;
    const replyTime = readTime(reply.createdAt);
    if (Number.isNaN(replyTime) === true || Number.isNaN(postTime) === true) return false;
    return replyTime >= postTime;
  });
}

/** Quotes to keep: about a quarter of `getQuoteTweets` quotes some other post. */
export function keepQuotes(quotes: XWrittenPost[], postID: string): XWrittenPost[] {
  return quotes.filter((quote) => quote.quotedPostID === postID && quote.author.handle !== '');
}

type EngagementSources = {
  post: XPost;
  reposters: XUser[];
  replies: XWrittenPost[];
  quotes: XWrittenPost[];
};

/**
 * One entry per person, by lowercased handle, with every way they engaged and up to three
 * things they wrote. The post's author is not a lead of their own post. Capped at 500, in
 * the order people were read: reposts, then replies, then quotes.
 */
export function collectEngagers(sources: EngagementSources, cap: number = peopleCap): Engager[] {
  const authorHandle = normalizeHandle(sources.post.author.handle);
  const byHandle = new Map<string, Engager>();

  const add = (user: XUser, kind: EngagementKind, text: string) => {
    const handle = normalizeHandle(user.handle);
    if (handle === '' || handle === authorHandle) return;
    const existing = byHandle.get(handle);
    if (existing === undefined) {
      if (byHandle.size >= cap) return;
      byHandle.set(handle, { user, engagements: [kind], texts: text !== '' ? [text] : [] });
      return;
    }
    if (existing.engagements.includes(kind) === false) existing.engagements.push(kind);
    if (text !== '' && existing.texts.length < textsPerPerson) existing.texts.push(text);
  };

  for (const user of sources.reposters) add(user, 'repost', '');
  for (const reply of sources.replies) add(reply.author, 'reply', reply.text);
  for (const quote of sources.quotes) add(quote.author, 'quote', quote.text);
  return [...byHandle.values()];
}
