import { randomUUID } from 'node:crypto';
import { buildIndustryOptions } from '../../../lib/industries';
import { listMomentsForSignals } from '../../../lib/signals';
import { fastestGrowingThreshold } from '../../../lib/tables';
import type { Organization, OrganizationListQuery, Page, SlackDestination } from '../../../types';
import type { CargoClient } from '../client.types';
import { buildContactDetail, listContactPage } from './contacts';
import type { DemoChanges, DemoState } from './store';
import { buildDemoState } from './store';
import { buildOrganizationDetail, buildSuggestedMessage, buildTodayList } from './today';

const minimumDelay = 80;
const maximumDelay = 250;
const newOrganizationDayLimit = 30;
const millisecondsPerDay = 86_400_000;

async function wait(): Promise<void> {
  const delay = minimumDelay + Math.random() * (maximumDelay - minimumDelay);
  await new Promise((resolve) => setTimeout(resolve, delay));
}

function matchQuery(organization: Organization, query: OrganizationListQuery): boolean {
  const searchText = `${organization.name} ${organization.domain}`.toLowerCase();
  if (searchText.includes(query.search.trim().toLowerCase()) === false) return false;
  if (query.scoreBand !== 'any' && organization.scoreBand !== query.scoreBand) return false;
  if (query.industry !== '' && organization.industry !== query.industry) return false;
  if (query.view === 'saved') return organization.isSaved;
  if (query.view === 'fastest-growing') {
    return organization.contactGrowthPercent >= fastestGrowingThreshold;
  }
  if (query.view === 'new') {
    const ageInDays =
      (Date.now() - new Date(organization.firstSeenAt).getTime()) / millisecondsPerDay;
    return ageInDays <= newOrganizationDayLimit;
  }
  return true;
}

function compareOrganizations(
  first: Organization,
  second: Organization,
  query: OrganizationListQuery
): number {
  const firstValue = first[query.sortBy];
  const secondValue = second[query.sortBy];
  const order =
    typeof firstValue === 'string' && typeof secondValue === 'string'
      ? firstValue.localeCompare(secondValue)
      : Number(firstValue) - Number(secondValue);
  return query.sortDirection === 'ascending' ? order : -order;
}

function listOrganizationPage(state: DemoState, query: OrganizationListQuery): Page<Organization> {
  const matches = state.organizations
    .filter((organization) => matchQuery(organization, query))
    .sort((first, second) => compareOrganizations(first, second, query));
  return {
    items: matches.slice(query.offset, query.offset + query.limit),
    totalCount: matches.length
  };
}

function toggleID(
  organizationIDs: string[],
  organizationID: string,
  shouldInclude: boolean
): string[] {
  const remaining = organizationIDs.filter((candidate) => candidate !== organizationID);
  return shouldInclude === true ? [...remaining, organizationID] : remaining;
}

function findOrganization(changes: DemoChanges, organizationID: string): Organization | null {
  const organization = buildDemoState(changes).organizations.find(
    (candidate) => candidate.organizationID === organizationID
  );
  return organization !== undefined ? organization : null;
}

const demoSlackDestinations: SlackDestination[] = [
  { id: 'C0DEMOSALES', label: '#sales', group: 'Public channels' },
  { id: 'C0DEMOWINS', label: '#wins', group: 'Public channels' },
  { id: 'U0DEMOADA', label: '@Ada Lovelace', group: 'Users' }
];

export function createDemoCargoClient(changes: DemoChanges): CargoClient {
  return {
    getToday: async () => {
      await wait();
      return buildTodayList(buildDemoState(changes));
    },
    listOrganizations: async (query) => {
      await wait();
      return listOrganizationPage(buildDemoState(changes), query);
    },
    listIndustries: async () => {
      await wait();
      return buildIndustryOptions(
        buildDemoState(changes).organizations.map((organization) => organization.industry)
      );
    },
    getOrganization: async (organizationID) => {
      await wait();
      return buildOrganizationDetail(buildDemoState(changes), organizationID);
    },
    saveOrganization: async (organizationID, shouldSave) => {
      await wait();
      changes.savedOrganizationIDs = toggleID(
        changes.savedOrganizationIDs,
        organizationID,
        shouldSave
      );
      return findOrganization(changes, organizationID);
    },
    addOrganizationToCRM: async (organizationID) => {
      await wait();
      changes.crmOrganizationIDs = toggleID(changes.crmOrganizationIDs, organizationID, true);
      return findOrganization(changes, organizationID);
    },
    recordFeedback: async (organizationID, isUseful) => {
      await wait();
      changes.feedbackByOrganizationID[organizationID] = isUseful;
      return isUseful;
    },
    writeFirstMessage: async (organizationID) => {
      await wait();
      return buildSuggestedMessage(buildDemoState(changes), organizationID);
    },
    rewriteMessage: async (organizationID) => {
      await wait();
      const storedVariant = changes.messageVariantByOrganizationID[organizationID];
      const currentVariant = storedVariant !== undefined ? storedVariant : 0;
      changes.messageVariantByOrganizationID[organizationID] = currentVariant + 1;
      return buildSuggestedMessage(buildDemoState(changes), organizationID);
    },
    listContacts: async (query) => {
      await wait();
      return listContactPage(buildDemoState(changes), query);
    },
    getContact: async (contactID) => {
      await wait();
      return buildContactDetail(buildDemoState(changes), contactID);
    },
    getSettings: async () => {
      await wait();
      return changes.settings;
    },
    updateSettings: async (update) => {
      await wait();
      const { settings } = changes;
      if (update.connections !== undefined) Object.assign(settings.connections, update.connections);
      if (update.alerts !== undefined) Object.assign(settings.alerts, update.alerts);
      if (update.sellerDescription !== undefined) {
        settings.sellerDescription = update.sellerDescription;
      }
      settings.scores = { ...settings.scores, ...update.scores };
      return settings;
    },
    saveSignal: async (draft, signalID) => {
      await wait();
      const { settings } = changes;
      settings.signals =
        signalID === null
          ? [...settings.signals, { ...draft, id: `demo-signal-${randomUUID().slice(0, 8)}` }]
          : settings.signals.map((signal) =>
              signal.id === signalID ? { ...draft, id: signalID } : signal
            );
      settings.moments = listMomentsForSignals(settings.signals);
      return settings.signals;
    },
    removeSignal: async (signalID) => {
      await wait();
      const { settings } = changes;
      settings.signals = settings.signals.filter((signal) => signal.id !== signalID);
      settings.moments = listMomentsForSignals(settings.signals);
      return settings.signals;
    },
    savePersonalDailyList: async (list) => {
      await wait();
      changes.settings.personalDailyList = list;
      return list;
    },
    pickConnector: async (slug, connectorUuid) => {
      await wait();
      const choice = changes.settings.connectorChoices[slug];
      const picked = choice.choices.find((candidate) => candidate.uuid === connectorUuid);
      const fallback = choice.choices.find((candidate) => candidate.isDefault === true);
      const inUse = picked !== undefined ? picked : fallback;
      changes.settings.connectorChoices[slug] = {
        ...choice,
        inUse: inUse !== undefined ? { uuid: inUse.uuid, name: inUse.name } : null,
        isFollowingDefault: picked === undefined
      };
      return changes.settings.connectorChoices;
    },
    listSlackDestinations: async () => {
      await wait();
      return demoSlackDestinations;
    },
    importRecords: async (recordImport) => {
      await wait();
      const state = buildDemoState(changes);
      const knownDomains = new Set(state.organizations.map((organization) => organization.domain));
      const newDomains = new Set(
        recordImport.organizations
          .map((organization) => organization.domain)
          .filter((domain) => knownDomains.has(domain) === false)
      );
      const addedContactCount = recordImport.contacts.filter(
        (contact) =>
          knownDomains.has(contact.organizationDomain) === true ||
          newDomains.has(contact.organizationDomain) === true
      ).length;
      return {
        addedOrganizationCount: newDomains.size,
        addedContactCount,
        skippedContactCount: recordImport.contacts.length - addedContactCount
      };
    }
  };
}
