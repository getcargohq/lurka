import { describe, expect, it } from 'vitest';
import { getSeedSettings, parseSeedHandles } from './seedSettings';

describe('seed settings', () => {
  it('stay off unless LURKA_SEED_ENABLED is exactly true', () => {
    expect(getSeedSettings({ LURKA_SEED_HANDLES: 'acme_example' })).toEqual({ outcome: 'off' });
    expect(
      getSeedSettings({ LURKA_SEED_ENABLED: 'yes', LURKA_SEED_HANDLES: 'acme_example' })
    ).toEqual({ outcome: 'off' });
  });

  it('name the handle list when on without one', () => {
    expect(getSeedSettings({ LURKA_SEED_ENABLED: 'true', LURKA_SEED_HANDLES: ' , ' })).toEqual({
      outcome: 'missing',
      names: ['LURKA_SEED_HANDLES']
    });
  });

  it('read the handles and the defaults', () => {
    expect(
      getSeedSettings({ LURKA_SEED_ENABLED: 'true', LURKA_SEED_HANDLES: '@acme_example' })
    ).toEqual({
      outcome: 'on',
      handles: ['acme_example'],
      limits: { dailyReads: 20, hourUTC: 2 }
    });
  });

  it('take the daily cap and the hour from the environment, ignoring an hour past 23', () => {
    const settings = getSeedSettings({
      LURKA_SEED_ENABLED: 'true',
      LURKA_SEED_HANDLES: 'acme_example',
      LURKA_SEED_DAILY_READS: '3',
      LURKA_SEED_HOUR: '24'
    });

    expect(settings).toMatchObject({ limits: { dailyReads: 3, hourUTC: 2 } });
  });
});

describe('parseSeedHandles', () => {
  it('splits on commas and whitespace, drops the @, and keeps each handle once in order', () => {
    expect(
      parseSeedHandles('@Acme_Example, globex_example\n initech_example acme_example')
    ).toEqual(['acme_example', 'globex_example', 'initech_example']);
  });

  it('drops what cannot be a handle', () => {
    expect(parseSeedHandles('acme.example, a_handle_far_too_long_for_x, ok_example')).toEqual([
      'ok_example'
    ]);
  });
});
