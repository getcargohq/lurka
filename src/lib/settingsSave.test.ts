import { describe, expect, it } from 'vitest';
import type { Settings, SettingsUpdate } from '../types';
import { defaultScoreSettings } from './scores';
import { applySettingsUpdate, buildCompleteUpdate, createSettingsSaveQueue } from './settingsSave';
import { settingsBody } from './validators';

const stored: Settings = {
  userName: 'Camille Martin',
  userFirstName: '',
  userPicture: null,
  workspaceName: 'Northwind',
  connections: { hubspot: true, salesforce: false, slack: false },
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
  targetAccountCount: 10,
  isDemo: false,
  canSignOut: false
};

describe('quick settings changes', () => {
  it('a later save still carries an earlier unconfirmed change', () => {
    const afterScores = applySettingsUpdate(stored, {
      scores: { organization: { ...stored.scores.organization, behaviorWeightPercent: 55 } }
    });
    const afterChannel = applySettingsUpdate(afterScores, { alerts: { slackChannel: '#sales' } });

    const sent = buildCompleteUpdate(afterChannel, { alerts: { slackChannel: '#sales' } });

    expect(afterChannel.scores.organization.behaviorWeightPercent).toBe(55);
    expect(sent.alerts?.slackChannel).toBe('#sales');
    expect(settingsBody.safeParse(sent).success).toBe(true);
  });

  it('sends score settings only when they changed, and rejects ranges out of order', () => {
    const organization = { ...stored.scores.organization, behaviorWeightPercent: 55 };
    const intended = applySettingsUpdate(stored, { scores: { organization } });
    const sent = buildCompleteUpdate(intended, { scores: { organization } });

    expect(buildCompleteUpdate(stored, {})).not.toHaveProperty('scores');
    expect(sent.scores?.organization?.behaviorWeightPercent).toBe(55);
    expect(settingsBody.safeParse(sent).success).toBe(true);
    expect(
      settingsBody.safeParse({
        scores: { organization: { ...organization, ranges: { excellent: 50, good: 70, fair: 40 } } }
      }).success
    ).toBe(false);
  });

  it('leaves out stored values the API would reject', () => {
    const broken = {
      ...stored,
      alerts: { isEnabled: true, slackChannel: '', slackChannelLabel: '', timeZone: 'Mars/Olympus' }
    };

    expect(buildCompleteUpdate(broken, {}).alerts).toEqual({
      isEnabled: true
    });
    expect(settingsBody.safeParse(buildCompleteUpdate(broken, {})).success).toBe(true);
  });
});

function buildControlledSend() {
  const sent: SettingsUpdate[] = [];
  const finishes: Array<(outcome: Settings | Error) => void> = [];
  const send = (update: SettingsUpdate) =>
    new Promise<Settings>((resolve, reject) => {
      sent.push(update);
      finishes.push((outcome) => (outcome instanceof Error ? reject(outcome) : resolve(outcome)));
    });
  return { sent, finishes, send };
}

describe('saves made while one is still running', () => {
  it('are sent as one save that carries every change', async () => {
    const { sent, finishes, send } = buildControlledSend();
    const queue = createSettingsSaveQueue(send);
    const afterSetup = applySettingsUpdate(stored, { alerts: { isEnabled: false } });
    const afterChannel = applySettingsUpdate(afterSetup, { alerts: { slackChannel: '#sales' } });
    const description = 'We help sales teams.';
    const afterDescription = applySettingsUpdate(afterChannel, { sellerDescription: description });
    const afterAlerts = applySettingsUpdate(afterDescription, { alerts: { isEnabled: true } });

    const setupSave = queue.save(buildCompleteUpdate(afterSetup, { alerts: { isEnabled: false } }));
    const channelSave = queue.save(
      buildCompleteUpdate(afterChannel, { alerts: { slackChannel: '#sales' } })
    );
    const descriptionSave = queue.save(
      buildCompleteUpdate(afterDescription, { sellerDescription: description })
    );
    const alertsSave = queue.save(
      buildCompleteUpdate(afterAlerts, { alerts: { isEnabled: true } })
    );

    expect(sent).toHaveLength(1);
    finishes[0]?.(afterSetup);
    await setupSave;
    expect(queue.isBusy()).toBe(true);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.alerts).toMatchObject({
      slackChannel: '#sales',
      slackChannelLabel: '',
      isEnabled: true
    });
    expect(sent[1]?.sellerDescription).toBe(description);

    finishes[1]?.(afterAlerts);
    expect(await Promise.all([channelSave, descriptionSave, alertsSave])).toEqual([
      afterAlerts,
      afterAlerts,
      afterAlerts
    ]);
    expect(queue.isBusy()).toBe(false);
  });

  it('a failed save fails only for its own changes and the waiting save still goes', async () => {
    const { sent, finishes, send } = buildControlledSend();
    const queue = createSettingsSaveQueue(send);

    const firstSave = queue.save({ sellerDescription: 'We help sales teams.' });
    const secondSave = queue.save({ alerts: { isEnabled: true } });
    finishes[0]?.(new Error('Cargo is unavailable.'));

    await expect(firstSave).rejects.toThrow('Cargo is unavailable.');
    expect(sent).toHaveLength(2);
    finishes[1]?.(stored);
    await expect(secondSave).resolves.toEqual(stored);
  });
});
