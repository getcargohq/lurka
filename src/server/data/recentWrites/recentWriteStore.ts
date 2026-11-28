import type { Organization, SuggestedMessage } from '../../../types';
import type { RecentWrite, RecentWritePart, RecentWrites } from './recentWrites.types';

export const recentWriteLifetimeMs = 60_000;

export const emptyRecentWrites: RecentWrites = {
  organizations: {},
  feedback: {},
  messages: {}
};

function keepUnexpired<Changes>(
  writes: Record<string, RecentWrite<Changes>>,
  now: number
): Record<string, RecentWrite<Changes>> {
  return Object.fromEntries(Object.entries(writes).filter(([, write]) => write.expiresAt > now));
}

export function pruneRecentWrites(writes: RecentWrites, now: number): RecentWrites {
  return {
    organizations: keepUnexpired(writes.organizations, now),
    feedback: keepUnexpired(writes.feedback, now),
    messages: keepUnexpired(writes.messages, now)
  };
}

export function hasRecentWrites(writes: RecentWrites): boolean {
  return (
    Object.keys(writes.organizations).length > 0 ||
    Object.keys(writes.feedback).length > 0 ||
    Object.keys(writes.messages).length > 0
  );
}

export function rememberOrganization(
  writes: RecentWrites,
  organization: Organization,
  now: number
): RecentWrites {
  const { isSaved, isInCRM, crmOwnerName } = organization;
  return {
    ...writes,
    organizations: {
      ...writes.organizations,
      [organization.organizationID]: {
        changes: { isSaved, isInCRM, crmOwnerName },
        expiresAt: now + recentWriteLifetimeMs
      }
    }
  };
}

export function rememberFeedback(
  writes: RecentWrites,
  organizationID: string,
  isUseful: boolean,
  now: number
): RecentWrites {
  return {
    ...writes,
    feedback: {
      ...writes.feedback,
      [organizationID]: { changes: isUseful, expiresAt: now + recentWriteLifetimeMs }
    }
  };
}

export function rememberMessage(
  writes: RecentWrites,
  organizationID: string,
  message: SuggestedMessage,
  now: number
): RecentWrites {
  return {
    ...writes,
    messages: {
      ...writes.messages,
      [organizationID]: { changes: message, expiresAt: now + recentWriteLifetimeMs }
    }
  };
}

function listParts(writes: RecentWrites): RecentWritePart[] {
  const parts: RecentWritePart[] = [];
  for (const [organizationID, write] of Object.entries(writes.organizations)) {
    parts.push({
      key: `organization:${organizationID}`,
      write,
      writes: { ...emptyRecentWrites, organizations: { [organizationID]: write } }
    });
  }
  for (const [organizationID, write] of Object.entries(writes.feedback)) {
    parts.push({
      key: `feedback:${organizationID}`,
      write,
      writes: { ...emptyRecentWrites, feedback: { [organizationID]: write } }
    });
  }
  for (const [organizationID, write] of Object.entries(writes.messages)) {
    parts.push({
      key: `message:${organizationID}`,
      write,
      writes: { ...emptyRecentWrites, messages: { [organizationID]: write } }
    });
  }
  return parts;
}

export function planRecentWriteParts(
  before: RecentWrites,
  after: RecentWrites,
  limit: number
): { kept: RecentWritePart[]; droppedKeys: string[] } {
  const earlierWrites = new Map(listParts(before).map((part) => [part.key, part.write]));
  const newestFirst = listParts(after).sort(
    (first, second) => second.write.expiresAt - first.write.expiresAt
  );
  return {
    kept: newestFirst.slice(0, limit).filter((part) => earlierWrites.get(part.key) !== part.write),
    droppedKeys: newestFirst
      .slice(limit)
      .filter((part) => earlierWrites.has(part.key))
      .map((part) => part.key)
  };
}

function keepLater<Changes>(
  current: RecentWrite<Changes> | undefined,
  candidate: RecentWrite<Changes>
): RecentWrite<Changes> {
  return current !== undefined && current.expiresAt >= candidate.expiresAt ? current : candidate;
}

function mergeEntries<Changes>(
  merged: Record<string, RecentWrite<Changes>>,
  incoming: Record<string, RecentWrite<Changes>>
): Record<string, RecentWrite<Changes>> {
  const result = { ...merged };
  for (const [key, write] of Object.entries(incoming)) result[key] = keepLater(result[key], write);
  return result;
}

export function mergeRecentWrites(parts: RecentWrites[]): RecentWrites {
  return parts.reduce<RecentWrites>(
    (merged, part) => ({
      organizations: mergeEntries(merged.organizations, part.organizations),
      feedback: mergeEntries(merged.feedback, part.feedback),
      messages: mergeEntries(merged.messages, part.messages)
    }),
    emptyRecentWrites
  );
}
