import type { CountLabels, Platform } from '../types';
import { formatCompact } from './format';

/**
 * LinkedIn post ids and handles carry this prefix; X ones never can, since X ids are digits
 * and X handles are letters, digits and underscores. Store keys, workspace rows and links
 * therefore say which network they belong to without a column of their own.
 */
const LINKEDIN_PREFIX = 'li-';

const X_HANDLE_PATTERN = /^\w{1,15}$/;

/** A LinkedIn member id or chosen profile name, after the prefix. */
const LINKEDIN_NAME_PATTERN = /^[\w-]{2,100}$/;

/** A LinkedIn member id as LinkedIn's own links carry it, rather than a chosen profile name. */
const LINKEDIN_MEMBER_ID_PATTERN = /^ACo[\w-]{10,}$/;

const X_COUNT_LABELS: CountLabels = { reposts: 'reposts', replies: 'replies', quotes: 'quotes' };

const LINKEDIN_COUNT_LABELS: CountLabels = {
  reposts: 'reactions',
  replies: 'comments',
  quotes: 'reposts'
};

/** Whether a post id or handle is LinkedIn's, by its prefix. */
export function checkIsLinkedInKey(key: string): boolean {
  return key.startsWith(LINKEDIN_PREFIX) === true;
}

/** The network a post id or a handle belongs to. */
export function getPlatform(key: string): Platform {
  return checkIsLinkedInKey(key) === true ? 'linkedin' : 'x';
}

/** Whether a handle is one Lurka could have stored: an X handle, or a LinkedIn key. */
export function checkIsHandle(handle: string): boolean {
  if (checkIsLinkedInKey(handle) === true) {
    return LINKEDIN_NAME_PATTERN.test(getLinkedInID(handle)) === true;
  }
  return X_HANDLE_PATTERN.test(handle) === true;
}

/** A LinkedIn activity id, or a member id or profile name, as Lurka keys it. */
export function toLinkedInKey(id: string): string {
  return `${LINKEDIN_PREFIX}${id}`;
}

/** The id LinkedIn knows, without Lurka's prefix. */
export function getLinkedInID(key: string): string {
  return checkIsLinkedInKey(key) === true ? key.slice(LINKEDIN_PREFIX.length) : key;
}

/** The activity URN LinkedIn names a post by, from Lurka's post id. */
export function buildActivityURN(postID: string): string {
  return `urn:li:activity:${getLinkedInID(postID)}`;
}

export function getPlatformName(platform: Platform): string {
  return platform === 'linkedin' ? 'LinkedIn' : 'X';
}

/** What a read collects on the post's network, for "Reading …" lines. */
export function getEngagementWords(postID: string): string {
  return getPlatform(postID) === 'linkedin'
    ? 'reactions and comments'
    : 'replies, reposts and quotes';
}

export function getCountLabels(postID: string): CountLabels {
  return getPlatform(postID) === 'linkedin' ? LINKEDIN_COUNT_LABELS : X_COUNT_LABELS;
}

/** Where a person's profile opens. */
export function buildProfileURL(handle: string): string {
  if (getPlatform(handle) === 'linkedin') {
    return `https://www.linkedin.com/in/${encodeURIComponent(getLinkedInID(handle))}`;
  }
  return `https://x.com/${encodeURIComponent(handle)}`;
}

/**
 * How a handle reads next to a name: `@acme` on X, `in/acme` on LinkedIn, and nothing for a
 * LinkedIn member id, which means nothing to a reader.
 */
export function formatHandle(handle: string): string {
  if (handle === '') return '';
  if (getPlatform(handle) === 'x') return `@${handle}`;
  const id = getLinkedInID(handle);
  return LINKEDIN_MEMBER_ID_PATTERN.test(id) === true ? '' : `in/${id}`;
}

/** What a person's follow-up button says: answer the reply on X, open the profile on LinkedIn. */
export function getFollowUpLabel(handle: string): string {
  return getPlatform(handle) === 'linkedin' ? 'Open on LinkedIn' : 'Reply on X';
}

/** How to reach a person directly on their network. */
export function getReachLabel(handle: string): string {
  return getPlatform(handle) === 'linkedin' ? 'Message on LinkedIn' : 'DM on X';
}

/** The follower line under a name: X gives a count, LinkedIn does not, so it names the network. */
export function formatAudience(handle: string, followersCount: number): string {
  return getPlatform(handle) === 'x' ? `${formatCompact(followersCount)} followers` : 'LinkedIn';
}

export function getNetworkHost(platform: Platform): string {
  return platform === 'linkedin' ? 'linkedin.com' : 'x.com';
}

/** Where the address bar of a post window says the post lives. */
export function formatPostHost(postID: string, authorHandle: string): string {
  const platform = getPlatform(postID);
  const host = getNetworkHost(platform);
  if (platform === 'x') return `${host}/${authorHandle}`;
  const shown = formatHandle(authorHandle);
  return shown !== '' ? `${host}/${shown}` : host;
}

/** Who wrote a post, as a sentence names them: `@acme` on X, the author's name on LinkedIn. */
export function formatAuthor(postID: string, authorHandle: string, authorName: string): string {
  if (getPlatform(postID) === 'x') return `@${authorHandle}`;
  return authorName !== '' ? authorName : 'a LinkedIn member';
}
