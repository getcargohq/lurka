import { describe, expect, it } from 'vitest';
import { getBotSettings } from './botSettings';

const credentials = {
  X_BOT_CONSUMER_KEY: 'key',
  X_BOT_CONSUMER_SECRET: 'secret',
  X_BOT_ACCESS_TOKEN: 'token',
  X_BOT_ACCESS_SECRET: 'token-secret',
  X_BOT_USER_ID: '900',
  X_BOT_HANDLE: '@lurka'
};

describe('the reply bot’s settings', () => {
  it('stay off unless LURKA_BOT_ENABLED is exactly true', () => {
    expect(getBotSettings({ ...credentials })).toEqual({ outcome: 'off' });
    expect(getBotSettings({ ...credentials, LURKA_BOT_ENABLED: 'yes' })).toEqual({
      outcome: 'off'
    });
  });

  it('name every missing credential when on', () => {
    expect(getBotSettings({ LURKA_BOT_ENABLED: 'true', X_BOT_USER_ID: '900' })).toEqual({
      outcome: 'missing',
      names: [
        'X_BOT_CONSUMER_KEY',
        'X_BOT_CONSUMER_SECRET',
        'X_BOT_ACCESS_TOKEN',
        'X_BOT_ACCESS_SECRET',
        'X_BOT_HANDLE'
      ]
    });
  });

  it('take the defaults, or the env overrides that are whole numbers', () => {
    const settings = getBotSettings({
      ...credentials,
      LURKA_BOT_ENABLED: 'true',
      LURKA_BOT_DAILY_REPLIES: '40',
      LURKA_BOT_MIN_FOLLOWERS: 'many'
    });

    expect(settings).toMatchObject({
      outcome: 'on',
      account: { userID: '900', handle: 'lurka' },
      limits: { dailyReplies: 40, authorDailyReplies: 3, minAccountAgeDays: 30, minFollowers: 20 }
    });
  });
});
