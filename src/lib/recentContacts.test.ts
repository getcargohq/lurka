import { describe, expect, it } from 'vitest';
import type { RecentContact } from '../types';
import { addRecentContact, applyRecentContacts, keepLiveContacts } from './recentContacts';
import { buildPerson, getAt } from './testFixtures';

function buildContact(overrides: Partial<RecentContact>): RecentContact {
  return {
    workspaceUuid: 'workspace-1',
    handle: 'ada',
    kind: 'email',
    value: 'ada@acme.example',
    expiresAt: 1000,
    ...overrides
  };
}

describe('applyRecentContacts', () => {
  it('shows the newest contact found for each person and kind', () => {
    const people = applyRecentContacts(
      [buildPerson('ada')],
      [
        buildContact({ value: 'old@acme.example', expiresAt: 500 }),
        buildContact({ value: 'ada@acme.example', expiresAt: 900 }),
        buildContact({ kind: 'phone', value: '+1 555 0100' })
      ]
    );
    const person = getAt(people, 0);

    expect(person.email).toBe('ada@acme.example');
    expect(person.emailStatus).toBe('found');
    expect(person.phone).toBe('+1 555 0100');
    expect(person.phoneStatus).toBe('found');
  });

  it('marks an empty lookup as not found, and leaves people with no contact as they were', () => {
    const untouched = buildPerson('ben', { email: 'ben@acme.example', emailStatus: 'found' });
    const people = applyRecentContacts(
      [buildPerson('ada'), untouched],
      [buildContact({ value: '' })]
    );
    const ada = getAt(people, 0);
    const ben = getAt(people, 1);

    expect(ada.email).toBe('');
    expect(ada.emailStatus).toBe('notFound');
    expect(ben).toEqual(untouched);
  });
});

describe('the recent contacts a browser keeps', () => {
  it('replaces an older contact for the same person and kind, keeping the newest last', () => {
    const kept = addRecentContact(
      [buildContact({ value: 'old@acme.example' }), buildContact({ handle: 'ben' })],
      buildContact({ value: 'new@acme.example' }),
      12
    );

    expect(kept.map((contact) => [contact.handle, contact.value])).toEqual([
      ['ben', 'ada@acme.example'],
      ['ada', 'new@acme.example']
    ]);
  });

  it('keeps at most the limit, dropping the oldest', () => {
    const kept = addRecentContact(
      [buildContact({ handle: 'one' }), buildContact({ handle: 'two' })],
      buildContact({ handle: 'three' }),
      2
    );

    expect(kept.map((contact) => contact.handle)).toEqual(['two', 'three']);
  });

  it('keeps only the live contacts of the workspace asked for', () => {
    const contacts = [
      buildContact({ handle: 'live', expiresAt: 2000 }),
      buildContact({ handle: 'expired', expiresAt: 1000 }),
      buildContact({ handle: 'elsewhere', workspaceUuid: 'workspace-2', expiresAt: 2000 })
    ];
    const live = keepLiveContacts(contacts, 'workspace-1', 1000);

    expect(live.map((contact) => contact.handle)).toEqual(['live']);
  });
});
