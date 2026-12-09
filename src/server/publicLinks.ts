import 'server-only';
import { buildResultPath } from '../lib/routes';
import { getAppURL } from './cargo/settings';

/** The public link to an answer, as shared on X. */
export function getShareURL(postID: string): string {
  const base = getAppURL();
  return `${base !== undefined ? base.replace(/\/+$/, '') : 'http://localhost:3000'}${buildResultPath(postID)}`;
}

/**
 * The answer link as the bot account writes it in a post or reply. X refuses a post through the
 * synced session when a link ends in `/x/<digits>`, as an X answer's does, and takes the same
 * link with a trailing slash, which the site redirects to the answer (observed on 2026-12-09).
 */
export function getBotShareURL(postID: string): string {
  return `${getShareURL(postID)}/`;
}
