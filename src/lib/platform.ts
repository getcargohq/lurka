import type { CountLabels, Platform } from '../types';

/**
 * LinkedIn post ids and handles carry this prefix; X ones never can, since X ids are digits
 * and X handles are letters, digits and underscores. Store keys, workspace rows and links
 * therefore say which network they belong to without a column of their own.
 */
const LINKEDIN_PREFIX = 'li-';

/** A LinkedIn member id as LinkedIn's own links carry it, rather than a chosen profile name. */
const LINKEDIN_MEMBER_ID_PATTERN = /^ACo[\w-]{10,}$/;

const X_COUNT_LABELS: CountLabels = { reposts: 'reposts', replies: 'replies', quotes: 'quotes' };

const LINKEDIN_COUNT_LABELS: CountLabels = {
  reposts: 'reactions',
  replies: 'comments',
  quotes: 'reposts'
};

export function getPostPlatform(postID: string): Platform {
  return postID.startsWith(LINKEDIN_PREFIX) === true ? 'linkedin' : 'x';
}

export function getHandlePlatform(handle: string): Platform {
  return handle.startsWith(LINKEDIN_PREFIX) === true ? 'linkedin' : 'x';
}

/** A LinkedIn activity id, or a member id or profile name, as Lurka keys it. */
export function toLinkedInKey(id: string): string {
  return `${LINKEDIN_PREFIX}${id}`;
}

/** The id LinkedIn knows, without Lurka's prefix. */
export function getLinkedInID(key: string): string {
  return key.startsWith(LINKEDIN_PREFIX) === true ? key.slice(LINKEDIN_PREFIX.length) : key;
}

export function getPlatformName(platform: Platform): string {
  return platform === 'linkedin' ? 'LinkedIn' : 'X';
}

/** What a read collects on the post's network, for "Reading …" lines. */
export function getEngagementWords(postID: string): string {
  return getPostPlatform(postID) === 'linkedin'
    ? 'reactions and comments'
    : 'replies, reposts and quotes';
}

export function getCountLabels(postID: string): CountLabels {
  return getPostPlatform(postID) === 'linkedin' ? LINKEDIN_COUNT_LABELS : X_COUNT_LABELS;
}

/** Where a person's profile opens. */
export function buildProfileURL(handle: string): string {
  if (getHandlePlatform(handle) === 'linkedin') {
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
  if (getHandlePlatform(handle) === 'x') return `@${handle}`;
  const id = getLinkedInID(handle);
  return LINKEDIN_MEMBER_ID_PATTERN.test(id) === true ? '' : `in/${id}`;
}

/** Where the address bar of a post window says the post lives. */
export function formatPostHost(postID: string, authorHandle: string): string {
  if (getPostPlatform(postID) === 'linkedin') {
    const shown = formatHandle(authorHandle);
    return shown !== '' ? `linkedin.com/${shown}` : 'linkedin.com';
  }
  return `x.com/${authorHandle}`;
}

/** Who wrote a post, as a sentence names them: `@acme` on X, the author's name on LinkedIn. */
export function formatAuthor(postID: string, authorHandle: string, authorName: string): string {
  if (getPostPlatform(postID) === 'x') return `@${authorHandle}`;
  return authorName !== '' ? authorName : 'a LinkedIn member';
}
