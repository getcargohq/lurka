import type { Organization, SuggestedMessage } from '../../../types';
import type { CargoClient, RecentSaves } from '../client.types';
import {
  pruneRecentWrites,
  rememberFeedback,
  rememberMessage,
  rememberOrganization
} from './recentWriteStore';
import type { RecentWrites } from './recentWrites.types';

function overlayOrganization(
  organization: Organization,
  writes: RecentWrites,
  now: number
): Organization {
  const write = writes.organizations[organization.organizationID];
  return write !== undefined && write.expiresAt > now
    ? { ...organization, ...write.changes }
    : organization;
}

export function listRecentSaves(writes: RecentWrites, now: number): RecentSaves {
  const unexpiredChanges = Object.entries(writes.organizations)
    .filter(([, write]) => write.expiresAt > now)
    .map(([organizationID, write]) => ({ organizationID, isSaved: write.changes.isSaved }));
  return {
    savedOrganizationIDs: unexpiredChanges
      .filter((change) => change.isSaved === true)
      .map((change) => change.organizationID),
    unsavedOrganizationIDs: unexpiredChanges
      .filter((change) => change.isSaved === false)
      .map((change) => change.organizationID)
  };
}

export function withRecentWrites(
  client: CargoClient,
  initialWrites: RecentWrites,
  getNow: () => number = Date.now
): { client: CargoClient; getRecentWrites: () => RecentWrites } {
  let writes = pruneRecentWrites(initialWrites, getNow());

  const showOrganization = (organization: Organization) =>
    overlayOrganization(organization, writes, getNow());

  const showMessage = (organizationID: string, storedMessage: SuggestedMessage | null) => {
    const write = writes.messages[organizationID];
    return write !== undefined && write.expiresAt > getNow() ? write.changes : storedMessage;
  };

  const keepOrganization = (organization: Organization | null) => {
    if (organization !== null) writes = rememberOrganization(writes, organization, getNow());
    return organization;
  };

  return {
    getRecentWrites: () => writes,
    client: {
      ...client,
      getToday: async () => {
        const today = await client.getToday();
        return {
          ...today,
          items: today.items.map((item) => ({
            ...item,
            organization: showOrganization(item.organization)
          }))
        };
      },
      listOrganizations: async (query) => {
        const page = await client.listOrganizations(query, listRecentSaves(writes, getNow()));
        return { ...page, items: page.items.map(showOrganization) };
      },
      getOrganization: async (organizationID) => {
        const detail = await client.getOrganization(organizationID);
        if (detail === null) return null;
        const feedback = writes.feedback[organizationID];
        return {
          ...detail,
          organization: showOrganization(detail.organization),
          suggestedMessage:
            detail.whyNow !== null ? showMessage(organizationID, detail.suggestedMessage) : null,
          feedback:
            feedback !== undefined && feedback.expiresAt > getNow()
              ? feedback.changes
              : detail.feedback
        };
      },
      writeFirstMessage: async (organizationID) => {
        const recentMessage = showMessage(organizationID, null);
        if (recentMessage !== null) return recentMessage;
        const message = await client.writeFirstMessage(organizationID);
        if (message !== null) writes = rememberMessage(writes, organizationID, message, getNow());
        return message;
      },
      rewriteMessage: async (organizationID) => {
        const message = await client.rewriteMessage(
          organizationID,
          showMessage(organizationID, null)
        );
        if (message !== null) writes = rememberMessage(writes, organizationID, message, getNow());
        return message;
      },
      recordFeedback: async (organizationID, isUseful) => {
        const recorded = await client.recordFeedback(organizationID, isUseful);
        writes = rememberFeedback(writes, organizationID, recorded, getNow());
        return recorded;
      },
      saveOrganization: async (organizationID, shouldSave) =>
        keepOrganization(await client.saveOrganization(organizationID, shouldSave)),
      addOrganizationToCRM: async (organizationID) =>
        keepOrganization(await client.addOrganizationToCRM(organizationID))
    }
  };
}
