import type { Metadata } from 'next';
import type { PostSummary, PublicResult } from '../types';
import { formatCount, pluralize, summarizePostText } from './format';

/** Google shows about 60 characters of a title; the layout adds " · Lurka" after this. */
const TITLE_LIMIT = 60;
const EXCERPT_LIMIT = 90;
const PENDING_TITLE = 'Who could buy';

/**
 * A result page's title, description and canonical address. A finished answer leads with whose
 * post it is, so the page ranks for the author's name: "Who could buy from Acme’s post on X: 6 of
 * 34". A post still waiting, being read or unreadable keeps the plain title.
 */
export function buildResultMetadata(result: PublicResult, resultURL: string): Metadata {
  const alternates = { canonical: resultURL };
  if (result.outcome !== 'done') return { title: PENDING_TITLE, alternates };
  const title = buildResultTitle(result.summary);
  const description = buildResultDescription(result.summary);
  return {
    title,
    description,
    alternates,
    openGraph: { title, description, url: resultURL, type: 'website' },
    twitter: { card: 'summary_large_image', title, description }
  };
}

/** The title, the author's name cut short, on a word, when the whole title would pass the limit. */
export function buildResultTitle(summary: PostSummary): string {
  const counts = `${formatCount(summary.breakdown.couldBuy)} of ${formatCount(summary.counts.engaged)}`;
  const author = getAuthorLabel(summary);
  const build = (name: string) => `Who could buy from ${name}’s post on X: ${counts}`;
  const room = TITLE_LIMIT - build('').length;
  if (author.length <= room) return build(author);
  return build(`${cutAtWord(author, Math.max(1, room - 1))}…`);
}

/** The author's name and handle, an excerpt of the post, and what the read found. */
export function buildResultDescription(summary: PostSummary): string {
  const { post } = summary;
  const name = post.authorName.trim();
  const author = name !== '' ? `${name} (@${post.authorHandle})` : `@${post.authorHandle}`;
  const excerpt = summarizePostText(post.text, EXCERPT_LIMIT);
  const posted = excerpt !== '' ? `${author} on X: “${excerpt}”` : `A post by ${author} on X.`;
  const engaged = pluralize(summary.counts.engaged, 'person', 'people');
  return `${posted} Lurka read the ${engaged} who engaged: ${formatCount(summary.breakdown.couldBuy)} could buy.`;
}

/** The first `limit` characters, ending on a whole word when there is a space to end on. */
function cutAtWord(text: string, limit: number): string {
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd();
}

/** The display name, or the handle when X gave no name. */
function getAuthorLabel(summary: PostSummary): string {
  const name = summary.post.authorName.trim();
  return name !== '' ? name : `@${summary.post.authorHandle}`;
}
