import type { Metadata } from 'next';
import type { AuthorOverview } from '../types';
import { checkIsAuthorIndexable } from './authors';
import { formatCount, pluralize } from './format';
import { formatHandle, getPlatform, getPlatformName } from './platform';
import { cutAtWord, formatAuthorWithHandle, NOT_INDEXED, TITLE_LIMIT } from './resultMetadata';

/**
 * An author's page title, description and canonical address. It leads with their name, so the
 * page ranks for it: "Who could buy from Acme’s posts on X". An author with a single answer is
 * kept out of the index, since their page would only repeat that post's.
 */
export function buildAuthorMetadata(author: AuthorOverview, authorURL: string): Metadata {
  const title = buildAuthorTitle(author);
  const description = buildAuthorDescription(author);
  return {
    title,
    description,
    alternates: { canonical: authorURL },
    robots: checkIsAuthorIndexable(author) === true ? undefined : NOT_INDEXED,
    openGraph: { title, description, url: authorURL, type: 'profile' },
    twitter: { card: 'summary', title, description }
  };
}

/** The title within the limit: the network goes first, then the name is cut short, on a word. */
export function buildAuthorTitle(author: AuthorOverview): string {
  const name = getAuthorName(author);
  const network = getPlatformName(getPlatform(author.handle));
  const withNetwork = `Who could buy from ${name}’s posts on ${network}`;
  if (withNetwork.length <= TITLE_LIMIT) return withNetwork;
  const build = (shown: string) => `Who could buy from ${shown}’s posts`;
  const room = TITLE_LIMIT - build('').length;
  if (name.length <= room) return build(name);
  return build(`${cutAtWord(name, Math.max(1, room - 1))}…`);
}

/** Who they are, how many of their posts Lurka answered, and what the reads found together. */
export function buildAuthorDescription(author: AuthorOverview): string {
  const who = formatAuthorWithHandle(author.name, author.handle);
  const network = getPlatformName(getPlatform(author.handle));
  const posts = pluralize(author.posts.length, 'post', 'posts');
  const engaged = pluralize(author.engaged, 'person', 'people');
  return `${who}: ${posts} on ${network} checked on Lurka. Of the ${engaged} who engaged, ${formatCount(author.couldBuy)} could buy.`;
}

/** The display name, or the handle when the network gave no name. */
export function getAuthorName(author: AuthorOverview): string {
  const name = author.name.trim();
  if (name !== '') return name;
  const handle = formatHandle(author.handle);
  return handle !== '' ? handle : 'a LinkedIn member';
}
