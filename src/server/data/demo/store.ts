import { defaultScoreSettings } from '../../../lib/scores';
import { buildDefaultSignalDraft, emptySignalFilters } from '../../../lib/signals';
import type { Settings, Signal } from '../../../types';
import type { SeedData } from './fixtures/seed';
import { createSeedData } from './fixtures/seed';

export type DemoChanges = {
  settings: Settings;
  savedOrganizationIDs: string[];
  crmOrganizationIDs: string[];
  feedbackByOrganizationID: Record<string, boolean>;
  messageVariantByOrganizationID: Record<string, number>;
};

export type DemoState = SeedData & {
  settings: Settings;
  feedbackByOrganizationID: Record<string, boolean>;
  messageVariantByOrganizationID: Record<string, number>;
};

const globalWithSeed = globalThis as typeof globalThis & { tiltlySeed?: SeedData };

function getSeedData(): SeedData {
  if (globalWithSeed.tiltlySeed === undefined) {
    globalWithSeed.tiltlySeed = createSeedData();
  }
  return globalWithSeed.tiltlySeed;
}

const demoSignals: Signal[] = [
  { ...buildDefaultSignalDraft('fundraising'), id: 'demo-signal-funding', name: 'Fresh funding' },
  {
    ...buildDefaultSignalDraft('jobOffers'),
    id: 'demo-signal-hiring',
    name: 'Hiring RevOps',
    filters: {
      ...emptySignalFilters,
      jobTitles: ['sales operations', 'revenue operations', 'go-to-market']
    }
  },
  {
    ...buildDefaultSignalDraft('jobChanges'),
    id: 'demo-signal-fans',
    name: 'Contacts changing jobs',
    reach: 'watchlist'
  },
  {
    ...buildDefaultSignalDraft('socialMentions'),
    id: 'demo-signal-posts',
    name: 'Posts about pipeline',
    filters: { ...emptySignalFilters, keywords: ['pipeline visibility', 'outbound'] }
  }
];

export function createInitialChanges(): DemoChanges {
  return {
    settings: {
      userName: 'Camille Martin',
      userFirstName: 'Camille',
      userPicture: null,
      workspaceName: 'Northwind',
      connections: { hubspot: false, salesforce: false, slack: false },
      connectURL: null,
      workspaceURL: null,
      connectionLogos: {},
      connectorChoices: {
        hubspot: {
          choices: [{ uuid: 'demo-hubspot', name: 'Northwind HubSpot', isDefault: true }],
          inUse: { uuid: 'demo-hubspot', name: 'Northwind HubSpot' },
          isFollowingDefault: true
        },
        salesforce: { choices: [], inUse: null, isFollowingDefault: true },
        slack: { choices: [], inUse: null, isFollowingDefault: true }
      },
      personalDailyList: {
        isEnabled: false,
        hour: 7,
        timeZone: null,
        destination: { kind: 'email' }
      },
      members: [
        {
          uuid: 'demo-ada',
          name: 'Ada Lovelace',
          email: 'ada@northwind.example',
          picture: null,
          role: 'Admin'
        },
        {
          uuid: 'demo-grace',
          name: 'Grace Hopper',
          email: 'grace@northwind.example',
          picture: null,
          role: 'Editor'
        }
      ],
      credits: {
        left: 871886,
        planRemaining: 0,
        planIncluded: 0,
        additional: 871886,
        resetsAt: '2026-12-01T00:00:00.000Z',
        buyURL: 'https://app.getcargo.io'
      },
      moments: {
        'fan-changed-jobs': true,
        'raised-money': true,
        hiring: true,
        'posted-about-problem': true,
        'started-using-tool': false
      },
      alerts: {
        isEnabled: true,
        slackChannel: 'C0DEMOSALES',
        slackChannelLabel: '#sales',
        timeZone: ''
      },
      scores: defaultScoreSettings,
      signals: demoSignals,
      sellerDescription: '',
      targetAccountCount: 412,
      isDemo: true,
      canSignOut: false
    },
    savedOrganizationIDs: [],
    crmOrganizationIDs: [],
    feedbackByOrganizationID: {},
    messageVariantByOrganizationID: {}
  };
}

export function buildDemoState(changes: DemoChanges): DemoState {
  const seed = getSeedData();
  const organizations = seed.organizations.map((organization) => {
    const isInCRM = changes.crmOrganizationIDs.includes(organization.organizationID);
    return {
      ...organization,
      isSaved: changes.savedOrganizationIDs.includes(organization.organizationID),
      isInCRM,
      crmOwnerName: isInCRM === true ? changes.settings.userName : null
    };
  });
  return {
    organizations,
    contacts: seed.contacts,
    events: seed.events,
    settings: changes.settings,
    feedbackByOrganizationID: changes.feedbackByOrganizationID,
    messageVariantByOrganizationID: changes.messageVariantByOrganizationID
  };
}
