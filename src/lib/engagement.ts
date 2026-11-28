import type { Engagement, EngagementKind, Engager, XPost, XUser, XWrittenPost } from '../types';
import { peopleConfig } from './realreachConfig';
import { normalizeHandle } from './xParsing';

/** How many items a list asks X for: a little over the count it lags behind, never past the cap. */
export function getListLimit(count: number): number {
  return Math.min(
    peopleConfig.cap,
    Math.max(1, Math.round(count * peopleConfig.listMargin) + peopleConfig.listExtra)
  );
}

/**
 * Replies to keep. `getPostComments` returns the post itself first and some older posts that
 * are not replies to it, so a reply needs an author, another id, and a date no earlier than
 * the post's own.
 */
export function keepReplies(replies: XWrittenPost[], post: XPost): XWrittenPost[] {
  const postTime = new Date(post.createdAt).getTime();
  if (Number.isNaN(postTime) === true) return [];
  return replies.filter((reply) => {
    if (reply.author.handle === '' || reply.postID === post.postID) return false;
    const replyTime = new Date(reply.createdAt).getTime();
    return Number.isNaN(replyTime) === false && replyTime >= postTime;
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
 * One entry per person, by lowercased handle, with every way they engaged. The post's author
 * is not a lead of their own post. Capped with the people who wrote something first, replies
 * then quotes, then reposts: on a viral post reposters alone would fill the cap and push out
 * the quoters, the best signal. A map, since several hundred items each look up the people so far.
 */
export function collectEngagers(sources: EngagementSources, cap: number = peopleConfig.cap) {
  const authorHandle = normalizeHandle(sources.post.author.handle);
  const byHandle = new Map<string, Engager>();
  const items: { user: XUser; engagement: Engagement }[] = [
    ...sources.replies.map((reply) => ({
      user: reply.author,
      engagement: buildEngagement('reply', reply)
    })),
    ...sources.quotes.map((quote) => ({
      user: quote.author,
      engagement: buildEngagement('quote', quote)
    })),
    ...sources.reposters.map((user) => ({
      user,
      engagement: { kind: 'repost' as const, postID: '', text: '', at: '' }
    }))
  ];
  for (const { user, engagement } of items) {
    const handle = normalizeHandle(user.handle);
    if (handle === '' || handle === authorHandle) continue;
    const existing = byHandle.get(handle);
    if (existing !== undefined) {
      existing.engagements.push(engagement);
      continue;
    }
    if (byHandle.size < cap) byHandle.set(handle, { user, engagements: [engagement] });
  }
  return [...byHandle.values()];
}

/** What a person wrote on the post, newest first, at most as many as Jev reads. */
export function getWrittenTexts(engagements: Engagement[]): string[] {
  return engagements
    .filter((engagement) => engagement.text !== '')
    .map((engagement) => engagement.text)
    .slice(0, peopleConfig.textsPerPerson);
}

function buildEngagement(kind: EngagementKind, post: XWrittenPost): Engagement {
  return { kind, postID: post.postID, text: post.text.trim(), at: post.createdAt };
}
