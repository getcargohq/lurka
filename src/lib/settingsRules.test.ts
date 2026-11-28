import { describe, expect, it } from 'vitest';
import { moments } from './moments';
import { signalKinds } from './signals';
import { settingsBody } from './validators';

describe('alerts', () => {
  const alerts = { isEnabled: true, slackChannel: '#sales', timeZone: 'Europe/Paris' };

  it('the API accepts a real time zone and rejects made-up ones', () => {
    expect(settingsBody.safeParse({ alerts }).success).toBe(true);
    expect(settingsBody.safeParse({ alerts: { timeZone: 'Mars/Olympus' } }).success).toBe(false);
    expect(settingsBody.safeParse({ alerts: { timeZone: '' } }).success).toBe(false);
  });

  it('the API asks for a channel when one is sent', () => {
    expect(settingsBody.safeParse({ alerts: { slackChannel: '' } }).success).toBe(false);
  });
});

describe('moments', () => {
  it('has exactly one signal kind feeding each moment', () => {
    expect(signalKinds.map((kind) => kind.moment).sort()).toEqual(
      moments.map((moment) => moment.slug).sort()
    );
  });
});
