import type { Metadata } from 'next';
import type { PostSummary, PublicResult } from '../types';
import { formatCount, pluralize, summarizePostText } from './format';
import { formatHandle, getPlatform, getPlatformName } from './platform';

/** Google shows about 60 characters of a title; the layout adds " · Lurka" after this. */
export const TITLE_LIMIT = 60;
const EXCERPT_LIMIT = 90;
const PENDING_TITLE = 'Who could buy';
export const NOT_INDEXED = { index: false, follow: true };

/** Whether an answer belongs in search results and the sitemap: someone engaged with the post. */
export function checkIsIndexable(summary: PostSummary): boolean {
  return summary.counts.engaged > 0;
}

/**
 * A result page's title, description and canonical address. A finished answer leads with whose
 * post it is, so the page ranks for the author's name: "Who could buy from Acme’s post on X: 6 of
 * 34", or "on LinkedIn". A post still waiting, being read or unreadable keeps the plain title.
 * Only an answer with someone in it is worth a search result: every other page is kept out of
 * the index, so a run of empty pages never makes the site look thin.
 */
export function buildResultMetadata(result: PublicResult, resultURL: string): Metadata {
  const alternates = { canonical: resultURL };
  if (result.outcome !== 'done') {
    return { title: PENDING_TITLE, alternates, robots: NOT_INDEXED };
  }
  const title = buildResultTitle(result.summary);
  const description = buildResultDescription(result.summary);
  return {
    title,
    description,
    alternates,
    robots: checkIsIndexable(result.summary) === true ? undefined : NOT_INDEXED,
    openGraph: { title, description, url: resultURL, type: 'website' },
    twitter: { card: 'summary_large_image', title, description }
  };
}

/**
 * The title within the limit: the network goes first, since the page already says it, and only
 * then is the author's name cut short, on a word.
 */
export function buildResultTitle(summary: PostSummary): string {
  const counts = `${formatCount(summary.breakdown.couldBuy)} of ${formatCount(summary.counts.engaged)}`;
  const author = getAuthorLabel(summary);
  const network = getPlatformName(getPlatform(summary.post.postID));
  const withNetwork = `Who could buy from ${author}’s post on ${network}: ${counts}`;
  if (withNetwork.length <= TITLE_LIMIT) return withNetwork;
  const build = (name: string) => `Who could buy from ${name}’s post: ${counts}`;
  const room = TITLE_LIMIT - build('').length;
  if (author.length <= room) return build(author);
  return build(`${cutAtWord(author, Math.max(1, room - 1))}…`);
}

/** The author's name and handle, an excerpt of the post, and what the read found. */
export function buildResultDescription(summary: PostSummary): string {
  const { post } = summary;
  const author = formatAuthorWithHandle(post.authorName, post.authorHandle);
  const network = getPlatformName(getPlatform(post.postID));
  const excerpt = summarizePostText(post.text, EXCERPT_LIMIT);
  const posted =
    excerpt !== '' ? `${author} on ${network}: “${excerpt}”` : `A post by ${author} on ${network}.`;
  const engaged = pluralize(summary.counts.engaged, 'person', 'people');
  return `${posted} Lurka read the ${engaged} who engaged: ${formatCount(summary.breakdown.couldBuy)} could buy.`;
}

/** The first `limit` characters, ending on a whole word when there is a space to end on. */
export function cutAtWord(text: string, limit: number): string {
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd();
}

/** "Name (handle)", or whichever of the two the network gave. */
export function formatAuthorWithHandle(authorName: string, authorHandle: string): string {
  const name = authorName.trim();
  const handle = formatHandle(authorHandle);
  if (name === '') return handle;
  if (handle === '') return name;
  return `${name} (${handle})`;
}

/** The display name, or the handle when the network gave no name. */
function getAuthorLabel(summary: PostSummary): string {
  const name = summary.post.authorName.trim();
  return name !== '' ? name : formatHandle(summary.post.authorHandle);
}
