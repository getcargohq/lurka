import { describe, expect, it } from 'vitest';
import { getAutopostSettings } from './autopostSettings';

const credentials = {
  X_BOT_CONSUMER_KEY: 'key',
  X_BOT_CONSUMER_SECRET: 'secret',
  X_BOT_ACCESS_TOKEN: 'token',
  X_BOT_ACCESS_SECRET: 'access',
  X_BOT_USER_ID: '900',
  X_BOT_HANDLE: '@lurka'
};

describe('autopost settings', () => {
  it('stay off unless LURKA_AUTOPOST_ENABLED is exactly true', () => {
    expect(getAutopostSettings({ ...credentials })).toEqual({ outcome: 'off' });
    expect(getAutopostSettings({ ...credentials, LURKA_AUTOPOST_ENABLED: 'yes' })).toEqual({
      outcome: 'off'
    });
  });

  it('name every missing credential when on', () => {
    expect(getAutopostSettings({ LURKA_AUTOPOST_ENABLED: 'true', X_BOT_HANDLE: 'lurka' })).toEqual({
      outcome: 'missing',
      names: [
        'X_BOT_CONSUMER_KEY',
        'X_BOT_CONSUMER_SECRET',
        'X_BOT_ACCESS_TOKEN',
        'X_BOT_ACCESS_SECRET',
        'X_BOT_USER_ID'
      ]
    });
  });

  it('run dry with the defaults unless told otherwise', () => {
    expect(getAutopostSettings({ ...credentials, LURKA_AUTOPOST_ENABLED: 'true' })).toMatchObject({
      outcome: 'on',
      isDryRun: true,
      account: { userID: '900', handle: 'lurka' },
      limits: {
        dailyReads: 5,
        dailyPosts: 3,
        discoverHourUTC: 14,
        postHourUTC: 16,
        digestHourUTC: 15,
        isDigestEnabled: false
      }
    });
  });

  it('go live and take whole-number overrides, ignoring hours past 23', () => {
    const settings = getAutopostSettings({
      ...credentials,
      LURKA_AUTOPOST_ENABLED: 'true',
      LURKA_AUTOPOST_DRY_RUN: 'false',
      LURKA_AUTOPOST_DAILY_READS: '2',
      LURKA_AUTOPOST_DAILY_POSTS: 'many',
      LURKA_AUTOPOST_POST_HOUR: '30',
      LURKA_AUTOPOST_DISCOVER_HOUR: '12',
      LURKA_AUTOPOST_DIGEST: 'true'
    });

    expect(settings).toMatchObject({
      isDryRun: false,
      limits: {
        dailyReads: 2,
        dailyPosts: 3,
        postHourUTC: 16,
        discoverHourUTC: 12,
        isDigestEnabled: true
      }
    });
  });
});
