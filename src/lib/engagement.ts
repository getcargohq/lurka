import type {
  Engagement,
  EngagementKind,
  EngagementSources,
  Engager,
  Profile,
  SourcePost,
  WrittenPost
} from '../types';
import { PEOPLE_CONFIG } from './lurkaConfig';
import { normalizeHandle } from './xParsing';

/** How many items a list asks X for: a little over the count it lags behind, never past the cap. */
export function getListLimit(count: number): number {
  return Math.min(
    PEOPLE_CONFIG.listCap,
    Math.max(1, Math.round(count * PEOPLE_CONFIG.listMargin) + PEOPLE_CONFIG.listExtra)
  );
}

/**
 * Replies to keep. `getPostComments` returns the post itself first and some older posts that
 * are not replies to it, so a reply needs an author, another id, and a date no earlier than
 * the post's own.
 */
export function keepReplies(replies: WrittenPost[], post: SourcePost): WrittenPost[] {
  const postTime = new Date(post.createdAt).getTime();
  if (Number.isNaN(postTime) === true) return [];
  return replies.filter((reply) => {
    if (reply.author.handle === '' || reply.postID === post.postID) return false;
    const replyTime = new Date(reply.createdAt).getTime();
    return Number.isNaN(replyTime) === false && replyTime >= postTime;
  });
}

/** Quotes to keep: about a quarter of `getQuoteTweets` quotes some other post. */
export function keepQuotes(quotes: WrittenPost[], postID: string): WrittenPost[] {
  return quotes.filter((quote) => quote.quotedPostID === postID && quote.author.handle !== '');
}

/**
 * One entry per person, by lowercased handle, with every way they engaged. The post's author
 * is not a lead of their own post. People who wrote something come first, comments and replies
 * then quotes, then reposts and reactions, so a read that sorts only some of them keeps the best signal. A map, since
 * thousands of items each look up the people so far.
 */
export function collectEngagers(sources: EngagementSources, cap: number = PEOPLE_CONFIG.listCap) {
  const authorHandle = normalizeHandle(sources.post.author.handle);
  const byHandle = new Map<string, Engager>();
  const items: { user: Profile; engagement: Engagement }[] = [
    ...sources.comments.map((comment) => ({
      user: comment.author,
      engagement: buildEngagement('comment', comment)
    })),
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
    })),
    ...sources.reactors.map((user) => ({
      user,
      engagement: { kind: 'reaction' as const, postID: '', text: '', at: '' }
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

/** How each way of engaging reads as a label: "Replied", "Reacted". */
export const ENGAGEMENT_LABELS: Record<EngagementKind, string> = {
  reply: 'Replied',
  quote: 'Quoted',
  repost: 'Reposted',
  reaction: 'Reacted',
  comment: 'Commented'
};

/** The same, inside a sentence: "replied", "reacted". */
export function formatEngagementVerb(kind: EngagementKind): string {
  return ENGAGEMENT_LABELS[kind].toLowerCase();
}

/** A repost or a reaction: engaging without writing anything. */
export function checkIsSilent(kind: EngagementKind): boolean {
  return kind === 'repost' || kind === 'reaction';
}

/** What a person wrote on the post, newest first, at most as many as Jev reads. */
export function getWrittenTexts(engagements: Engagement[]): string[] {
  return engagements
    .filter((engagement) => engagement.text !== '')
    .map((engagement) => engagement.text)
    .slice(0, PEOPLE_CONFIG.textsPerPerson);
}

function buildEngagement(kind: EngagementKind, post: WrittenPost): Engagement {
  return { kind, postID: post.postID, text: post.text.trim(), at: post.createdAt };
}
