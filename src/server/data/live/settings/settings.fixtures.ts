import { defaultScoreSettings } from '../../../../lib/scores';
import type { Settings } from '../../../../types';
import { readAlerts } from './appSettings';

export const everyMomentFollowed: Settings['moments'] = {
  'fan-changed-jobs': true,
  'raised-money': true,
  hiring: true,
  'posted-about-problem': true,
  'started-using-tool': true
};

/** A live workspace's settings before the rep changed anything. */
export function buildTestSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    userName: 'Camille Martin',
    userFirstName: 'Camille',
    userPicture: null,
    workspaceName: 'Northwind',
    connections: { hubspot: true, salesforce: false, slack: false },
    connectURL: 'https://app.getcargo.io/workspaces/northwind/settings/connectors',
    workspaceURL: 'https://app.getcargo.io/workspaces/northwind',
    credits: null,
    connectionLogos: {},
    connectorChoices: {
      hubspot: { choices: [], inUse: null, isFollowingDefault: true },
      salesforce: { choices: [], inUse: null, isFollowingDefault: true },
      slack: { choices: [], inUse: null, isFollowingDefault: true }
    },
    personalDailyList: null,
    members: null,
    moments: everyMomentFollowed,
    alerts: readAlerts({}),
    signals: [],
    sellerDescription: '',
    scores: defaultScoreSettings,
    targetAccountCount: 10,
    isDemo: false,
    canSignOut: true,
    ...overrides
  };
}
