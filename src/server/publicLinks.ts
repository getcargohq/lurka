import 'server-only';
import { buildResultPath, chooseSignInPath } from '../lib/routes';
import { readAppURL } from './cargo/settings';
import { isDemo } from './mode';

const localURL = 'http://localhost:3000';

export function readPublicBaseURL(): string {
  const appURL = readAppURL();
  return (appURL !== undefined ? appURL : localURL).replace(/\/+$/, '');
}

export function readSignInHref(returnTo: string): string {
  return chooseSignInPath(isDemo(), returnTo);
}

export function buildShareURL(postID: string): string {
  return `${readPublicBaseURL()}${buildResultPath(postID)}`;
}

/** The line the landing page offers to paste into an agent. */
export function buildAgentLine(): string {
  return `Read ${readPublicBaseURL()}/llms.txt, then find the buyers in https://x.com/getcargohq/status/2123850834622742627`;
}
