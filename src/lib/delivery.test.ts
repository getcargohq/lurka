import { describe, expect, it } from 'vitest';
import type { Alerts } from '../types';
import { alertsToolName, chooseAlertTriggers, chooseSlackTarget, hasAlertTarget } from './delivery';

const parisAlerts: Alerts = {
  isEnabled: true,
  slackChannel: 'sales team',
  slackChannelLabel: '',
  timeZone: 'Europe/Paris'
};

describe('the alerts trigger', () => {
  it('runs every 15 minutes with the alert choices as its input', () => {
    expect(chooseAlertTriggers(parisAlerts)).toEqual([
      { name: 'Instant alerts', cron: '*/15 * * * *', data: parisAlerts }
    ]);
    expect(alertsToolName).toBe('Tiltly: instant alerts');
  });

  it('has no trigger when alerts are off or have nowhere to go', () => {
    expect(chooseAlertTriggers({ ...parisAlerts, isEnabled: false })).toEqual([]);
    expect(chooseAlertTriggers({ ...parisAlerts, slackChannel: '  ' })).toEqual([]);
    expect(hasAlertTarget(parisAlerts)).toBe(true);
  });
});

describe('finding the Slack channel or person the rep typed', () => {
  const channels = [
    { id: 'C0TESTCH01', name: 'sales-team' },
    { id: 'C0AAAAAAAAA', name: 'general' }
  ];
  const users = [{ id: 'U0BBBBBBBBB', name: 'camille', realName: 'Camille Martin' }];

  it('matches a channel by name the way people type it', () => {
    expect(chooseSlackTarget('sales team', channels, users)).toBe('C0TESTCH01');
    expect(chooseSlackTarget('#Sales-Team', channels, users)).toBe('C0TESTCH01');
  });

  it('uses an ID as it is', () => {
    expect(chooseSlackTarget('C0TESTCH01', [], [])).toBe('C0TESTCH01');
    expect(chooseSlackTarget('@U0BBBBBBBBB', [], [])).toBe('U0BBBBBBBBB');
  });

  it('sends to a person by handle or full name', () => {
    expect(chooseSlackTarget('@camille', channels, users)).toBe('U0BBBBBBBBB');
    expect(chooseSlackTarget('Camille Martin', channels, users)).toBe('U0BBBBBBBBB');
  });

  it('finds nothing for an unknown name', () => {
    expect(chooseSlackTarget('#marketing', channels, users)).toBeNull();
    expect(chooseSlackTarget('  ', channels, users)).toBeNull();
  });
});
