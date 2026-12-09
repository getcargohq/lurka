import type { ResultNetwork } from '../types';
import {
  buildActivityURN,
  checkIsHandle,
  checkIsLinkedInKey,
  getLinkedInID,
  getPlatform,
  toLinkedInKey
} from './platform';

const POST_ID_PATTERN = /^\d{5,25}$/;

/** A LinkedIn activity id: the digits after `activity:` in its URN. */
const ACTIVITY_ID_PATTERN = /^\d{15,25}$/;

const STATUS_PATTERN =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[^/]+|i(?:\/web)?)\/status(?:es)?\/(\d{5,25})(?:[/?#].*)?$/i;

/**
 * LinkedIn's two links to a post: the feed address with its activity URN, and the shared
 * `posts/<slug>-activity-<id>-<code>` address "Copy link to post" gives.
 */
const LINKEDIN_PATTERN =
  /^https?:\/\/(?:[a-z]{2,3}\.)?(?:www\.)?linkedin\.com\/(?:feed\/update\/urn(?::|%3A)li(?::|%3A)activity(?::|%3A)(\d{15,25})|posts\/[^?#]*?activity-(\d{15,25}))(?:[-/?#].*)?$/i;

const LINKEDIN_URN_PATTERN = /^urn:li:activity:(\d{15,25})$/i;

/**
 * LinkedIn's links that name a post by its content id rather than its activity id: the shared
 * `posts/<slug>-ugcPost-<id>-<code>` address "Copy link to post" often gives, its `share`
 * twin, and the feed addresses with those URNs. The two ids differ, so these need a lookup.
 */
const LINKEDIN_SHARE_PATTERN =
  /^https?:\/\/(?:[a-z]{2,3}\.)?(?:www\.)?linkedin\.com\/(?:feed\/update\/urn(?::|%3A)li(?::|%3A)(ugcPost|share)(?::|%3A)(\d{15,25})|posts\/[^?#]*?(ugcPost|share)-(\d{15,25}))(?:[-/?#].*)?$/i;

const LINKEDIN_SHARE_URN_PATTERN = /^urn:li:(ugcPost|share):(\d{15,25})$/i;

/**
 * The post id in what someone pasted: an X or Twitter post link or bare id, a LinkedIn post
 * link or activity URN (as `li-<id>`), or an id Lurka already made. Null for anything else,
 * so nothing that is not a post reaches Cargo.
 */
export function parsePostID(input: string): string | null {
  const trimmed = input.trim();
  if (POST_ID_PATTERN.test(trimmed) === true) return trimmed;
  if (
    checkIsLinkedInKey(trimmed) === true &&
    ACTIVITY_ID_PATTERN.test(getLinkedInID(trimmed)) === true
  ) {
    return trimmed;
  }
  const urn = trimmed.match(LINKEDIN_URN_PATTERN);
  if (urn !== null && urn[1] !== undefined) return toLinkedInKey(urn[1]);
  const withScheme = /^https?:\/\//i.test(trimmed) === true ? trimmed : `https://${trimmed}`;
  const status = withScheme.match(STATUS_PATTERN);
  if (status !== null && status[1] !== undefined) return status[1];
  const linkedIn = withScheme.match(LINKEDIN_PATTERN);
  if (linkedIn === null) return null;
  const activityID = linkedIn[1] !== undefined ? linkedIn[1] : linkedIn[2];
  return activityID !== undefined ? toLinkedInKey(activityID) : null;
}

/**
 * The feed address of a LinkedIn post pasted by its content id (`ugcPost` or `share`), for
 * `enrichPost` to name its activity id. Null for anything else, a post id included.
 */
export function parseLinkedInShareLink(input: string): string | null {
  const trimmed = input.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) === true ? trimmed : `https://${trimmed}`;
  const match = trimmed.match(LINKEDIN_SHARE_URN_PATTERN);
  const parts = match !== null ? [match[1], match[2]] : getShareLinkParts(withScheme);
  const [kind, id] = parts;
  if (kind === undefined || id === undefined) return null;
  const urnKind = kind.toLowerCase() === 'share' ? 'share' : 'ugcPost';
  return `https://www.linkedin.com/feed/update/urn:li:${urnKind}:${id}/`;
}

function getShareLinkParts(url: string): (string | undefined)[] {
  const match = url.match(LINKEDIN_SHARE_PATTERN);
  if (match === null) return [];
  return match[1] !== undefined ? [match[1], match[2]] : [match[3], match[4]];
}

/** The post on its own network. */
export function buildPostURL(handle: string, postID: string): string {
  if (getPlatform(postID) === 'linkedin') {
    return `https://www.linkedin.com/feed/update/${buildActivityURN(postID)}/`;
  }
  return `https://x.com/${encodeURIComponent(handle !== '' ? handle : 'i')}/status/${postID}`;
}

export function getResultNetwork(postID: string): ResultNetwork {
  return getPlatform(postID) === 'linkedin' ? 'li' : 'x';
}

/** The id in a result page address, without the network: an X id, or LinkedIn's own. */
export function getResultID(postID: string): string {
  return getPlatform(postID) === 'linkedin' ? getLinkedInID(postID) : postID;
}

/** The post id behind `/p/<network>/<id>`, or null for an address that names no post. */
export function parseResultParams(network: string, id: string): string | null {
  if (POST_ID_PATTERN.test(id) === false) return null;
  if (network === 'x') return id;
  if (network === 'li') return toLinkedInKey(id);
  return null;
}

/** The author handle behind `/by/<network>/<handle>`, or null for an address that names nobody. */
export function parseAuthorParams(network: string, handle: string): string | null {
  if (network !== 'x' && network !== 'li') return null;
  const key = network === 'li' ? toLinkedInKey(handle) : handle;
  return checkIsHandle(key) === true && getResultNetwork(key) === network ? key : null;
}
