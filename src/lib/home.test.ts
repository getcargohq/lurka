import { describe, expect, it } from 'vitest';
import type { Settings, TodayList } from '../types';
import { loadHome } from './home';
import { defaultScoreSettings } from './scores';

const settings: Settings = {
  userName: 'Camille Martin',
  userFirstName: '',
  userPicture: null,
  workspaceName: 'Northwind',
  connections: { hubspot: false, salesforce: false, slack: false },
  connectURL: null,
  workspaceURL: null,
  credits: null,
  connectionLogos: {},
  connectorChoices: {
    hubspot: { choices: [], inUse: null, isFollowingDefault: true },
    salesforce: { choices: [], inUse: null, isFollowingDefault: true },
    slack: { choices: [], inUse: null, isFollowingDefault: true }
  },
  personalDailyList: null,
  members: null,
  moments: {
    'fan-changed-jobs': true,
    'raised-money': true,
    hiring: true,
    'posted-about-problem': true,
    'started-using-tool': false
  },
  alerts: { isEnabled: false, slackChannel: '', slackChannelLabel: '', timeZone: 'Europe/Paris' },
  scores: defaultScoreSettings,
  signals: [],
  sellerDescription: '',
  targetAccountCount: 0,
  isDemo: false,
  canSignOut: false
};

const today: TodayList = {
  userFirstName: 'Camille',
  items: [],
  quietOrganizationCount: 12,
  foundCompanyCount: 0,
  week: { worthHelloCount: 3, reachedCount: 1, repliedCount: 0 }
};

function waitForPendingRejections(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 20));
}

describe('loading the Today page', () => {
  it('asks for the list while settings are still loading', async () => {
    const calls: string[] = [];
    const client = {
      getSettings: async () => {
        calls.push('settings started');
        await waitForPendingRejections();
        calls.push('settings finished');
        return settings;
      },
      getToday: async () => {
        calls.push('today started');
        return today;
      }
    };

    const home = await loadHome(client);

    expect(calls).toEqual(['today started', 'settings started', 'settings finished']);
    await expect(home.todayRequest).resolves.toEqual(today);
  });

  it('a failed list does not break reading the settings', async () => {
    const unhandledReasons: unknown[] = [];
    const recordUnhandled = (reason: unknown) => unhandledReasons.push(reason);
    process.on('unhandledRejection', recordUnhandled);
    const client = {
      getSettings: async () => {
        await waitForPendingRejections();
        return settings;
      },
      getToday: () => Promise.reject(new Error('The list query failed.'))
    };

    const home = await loadHome(client);
    await waitForPendingRejections();
    process.off('unhandledRejection', recordUnhandled);

    expect(home.settings).toEqual(settings);
    expect(unhandledReasons).toEqual([]);
  });

  it('the list error still reaches the part of the page that shows the list', async () => {
    const client = {
      getSettings: async () => settings,
      getToday: () => Promise.reject(new Error('The list query failed.'))
    };

    const home = await loadHome(client);

    await expect(home.todayRequest).rejects.toThrow('The list query failed.');
  });
});
