import { describe, expect, it } from 'vitest';
import { buildRecentContact } from '../../../lib/recentContacts';
import { decodeRecentContacts, encodeRecentContacts } from './recentContactsCookie';

const SECRET = 'a'.repeat(64);
const NOW = Date.parse('2026-11-28T12:00:00.000Z');

describe('the recent contacts cookie', () => {
  it('carries a contact back for its workspace while it is recent', () => {
    const contact = buildRecentContact('workspace-1', 'asker', 'email', 'ada@acme.example', NOW);
    const cookie = encodeRecentContacts([contact], SECRET);

    expect(decodeRecentContacts(cookie, SECRET, 'workspace-1', NOW + 1000)).toEqual([contact]);
    expect(decodeRecentContacts(cookie, SECRET, 'workspace-2', NOW + 1000)).toEqual([]);
    expect(decodeRecentContacts(cookie, SECRET, 'workspace-1', NOW + 10 * 60 * 1000)).toEqual([]);
  });

  it('ignores a cookie whose contacts were changed in the browser', () => {
    const contact = buildRecentContact('workspace-1', 'asker', 'email', 'ada@acme.example', NOW);
    const [, signature] = encodeRecentContacts([contact], SECRET).split('.');
    const forged = encodeRecentContacts([{ ...contact, value: 'eve@other.example' }], SECRET);
    const [forgedPayload] = forged.split('.');

    expect(
      decodeRecentContacts(`${forgedPayload}.${signature}`, SECRET, 'workspace-1', NOW)
    ).toEqual([]);
  });
});
