import { createHmac, timingSafeEqual } from 'node:crypto';
import { addRecentContact, keepLiveContacts } from '../../../lib/recentContacts';
import { recentContactsBody } from '../../../lib/validators';
import type { RecentContact } from '../../../types';

/**
 * The contacts this browser found in the last two minutes. A lookup's page refresh may land on
 * another instance, whose memory never saw it, while Cargo's reads still lag the write: the
 * cookie carries the answer there. It lives in the user's own browser only, and expires with
 * the overlay.
 */
export const recentContactsCookie = 'lurka-recent-contacts';

/** A cookie holds about 4 KB. */
const cookieContactLimit = 12;

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function encodeRecentContacts(contacts: RecentContact[], secret: string): string {
  const payload = Buffer.from(JSON.stringify(contacts)).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

/** The cookie's contacts of one workspace still within their lifetime, or none when forged. */
export function decodeRecentContacts(
  value: string | undefined,
  secret: string,
  workspaceUuid: string,
  now: number
): RecentContact[] {
  if (value === undefined) return [];
  const [payload, signature] = value.split('.');
  if (payload === undefined || signature === undefined) return [];
  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || timingSafeEqual(expected, received) === false) {
    return [];
  }
  try {
    const parsed = recentContactsBody.parse(
      JSON.parse(Buffer.from(payload, 'base64url').toString())
    );
    return keepLiveContacts(parsed, workspaceUuid, now);
  } catch {
    return [];
  }
}

/** The cookie's contacts with one more, the oldest dropped past what a cookie holds. */
export function addCookieContact(contacts: RecentContact[], added: RecentContact): RecentContact[] {
  return addRecentContact(contacts, added, cookieContactLimit);
}
