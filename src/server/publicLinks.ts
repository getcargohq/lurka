import 'server-only';
import { buildResultPath } from '../lib/routes';
import { getAppURL } from './cargo/settings';

/** The public link to an answer, as shared on X. */
export function getShareURL(postID: string): string {
  const base = getAppURL();
  return `${base !== undefined ? base.replace(/\/+$/, '') : 'http://localhost:3000'}${buildResultPath(postID)}`;
}
