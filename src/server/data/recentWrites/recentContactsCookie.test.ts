import { describe, expect, it } from 'vitest';
import { buildRecentContact } from '../../../lib/recentContacts';
import { decodeRecentContacts, encodeRecentContacts } from './recentContactsCookie';

const secret = 'a'.repeat(64);
const now = Date.parse('2026-11-28T12:00:00.000Z');

describe('the recent contacts cookie', () => {
  it('carries a contact back for its workspace while it is recent', () => {
    const contact = buildRecentContact('workspace-1', 'asker', 'email', 'ada@acme.example', now);
    const cookie = encodeRecentContacts([contact], secret);

    expect(decodeRecentContacts(cookie, secret, 'workspace-1', now + 1000)).toEqual([contact]);
    expect(decodeRecentContacts(cookie, secret, 'workspace-2', now + 1000)).toEqual([]);
    expect(decodeRecentContacts(cookie, secret, 'workspace-1', now + 10 * 60 * 1000)).toEqual([]);
  });

  it('ignores a cookie whose contacts were changed in the browser', () => {
    const contact = buildRecentContact('workspace-1', 'asker', 'email', 'ada@acme.example', now);
    const [, signature] = encodeRecentContacts([contact], secret).split('.');
    const forged = encodeRecentContacts([{ ...contact, value: 'eve@other.example' }], secret);
    const [forgedPayload] = forged.split('.');

    expect(
      decodeRecentContacts(`${forgedPayload}.${signature}`, secret, 'workspace-1', now)
    ).toEqual([]);
  });
});
