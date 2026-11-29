import 'server-only';
import { workspaceConfig } from '../../../lib/lurkaConfig';
import { addRecentContact, keepLiveContacts } from '../../../lib/recentContacts';
import type { JudgedPerson, PostAnalysis, ReadKey, RecentContact } from '../../../types';
import type { RecentRead } from './recentWrites.types';

/**
 * What this instance just wrote to the workspace model, kept in memory and never in the result
 * store: Cargo's reads lag writes by up to a minute, so pages overlay it on what a query
 * returns. A browser's own contact lookups also ride in its cookie (recentContactsCookie), which
 * reaches any instance.
 */
const recent: { reads: RecentRead[]; contacts: RecentContact[] } = { reads: [], contacts: [] };

/** Enough for every lookup a busy instance answers within a lifetime. */
const contactLimit = 2000;

function prune(now: number): void {
  recent.reads = recent.reads.filter((read) => read.expiresAt > now);
  recent.contacts = recent.contacts.filter((contact) => contact.expiresAt > now);
}

/** The rows of a read just written, until a query returns them. */
export function rememberRecentRead(
  workspaceUuid: string,
  analysis: PostAnalysis,
  now: number
): void {
  prune(now);
  const { postID } = analysis.post;
  recent.reads = [
    ...recent.reads.filter(
      (read) => read.workspaceUuid !== workspaceUuid || read.read.postID !== postID
    ),
    {
      workspaceUuid,
      read: { postID, judgedAt: analysis.judgedAt },
      people: analysis.people,
      expiresAt: now + workspaceConfig.recentWriteMilliseconds
    }
  ];
}

/** The people of a read this instance just wrote, or an empty list. */
export function getRecentReadPeople(
  workspaceUuid: string,
  read: ReadKey,
  now: number
): JudgedPerson[] {
  const found = recent.reads.find(
    (candidate) =>
      candidate.workspaceUuid === workspaceUuid &&
      candidate.read.postID === read.postID &&
      candidate.read.judgedAt === read.judgedAt &&
      candidate.expiresAt > now
  );
  return found !== undefined ? found.people : [];
}

export function forgetRecentRead(workspaceUuid: string, postID: string): void {
  recent.reads = recent.reads.filter(
    (read) => read.workspaceUuid !== workspaceUuid || read.read.postID !== postID
  );
}

export function rememberRecentContact(contact: RecentContact, now: number): void {
  prune(now);
  recent.contacts = addRecentContact(recent.contacts, contact, contactLimit);
}

export function getRecentContacts(workspaceUuid: string, now: number): RecentContact[] {
  return keepLiveContacts(recent.contacts, workspaceUuid, now);
}
