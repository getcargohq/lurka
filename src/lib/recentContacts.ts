import type { JudgedPerson, RecentContact } from '../types';
import { workspaceConfig } from './lurkaConfig';

export function buildRecentContact(
  workspaceUuid: string,
  handle: string,
  kind: RecentContact['kind'],
  value: string,
  now: number
): RecentContact {
  return {
    workspaceUuid,
    handle,
    kind,
    value,
    expiresAt: now + workspaceConfig.recentWriteMilliseconds
  };
}

/** The contacts of one workspace that are still within their lifetime. */
export function keepLiveContacts(
  contacts: RecentContact[],
  workspaceUuid: string,
  now: number
): RecentContact[] {
  return contacts.filter(
    (contact) => contact.workspaceUuid === workspaceUuid && contact.expiresAt > now
  );
}

/** Adds a contact, replacing an older one for the same person and kind, newest last. */
export function addRecentContact(
  contacts: RecentContact[],
  added: RecentContact,
  limit: number
): RecentContact[] {
  const others = contacts.filter(
    (contact) =>
      contact.workspaceUuid !== added.workspaceUuid ||
      contact.handle !== added.handle ||
      contact.kind !== added.kind
  );
  return [...others, added].slice(-limit);
}

/** People with the contacts found since their rows were read, the latest found winning. */
export function applyRecentContacts(
  people: JudgedPerson[],
  contacts: RecentContact[]
): JudgedPerson[] {
  if (contacts.length === 0) return people;
  const newestFirst = [...contacts].sort((left, right) => right.expiresAt - left.expiresAt);
  const findLatest = (handle: string, kind: RecentContact['kind']) =>
    newestFirst.find((contact) => contact.handle === handle && contact.kind === kind);
  return people.map((person) => {
    const email = findLatest(person.handle, 'email');
    const phone = findLatest(person.handle, 'phone');
    return {
      ...person,
      ...(email !== undefined
        ? { email: email.value, emailStatus: email.value !== '' ? 'found' : 'notFound' }
        : {}),
      ...(phone !== undefined
        ? { phone: phone.value, phoneStatus: phone.value !== '' ? 'found' : 'notFound' }
        : {})
    };
  });
}
