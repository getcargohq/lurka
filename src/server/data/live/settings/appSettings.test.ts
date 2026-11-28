import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { defaultScoreSettings } from '../../../../lib/scores';
import { readAppSettings, writeAppSettings } from './appSettings';

function buildFakeApi(stored: Record<string, unknown>) {
  const writes: { key: string; value: unknown }[] = [];
  const api = {
    oauth: {
      meta: {
        get: async (key: string) => stored[key],
        set: async (payload: { key: string; value: unknown }) => {
          writes.push(payload);
        }
      }
    }
  } as unknown as Api;
  return { api, writes };
}

describe('app settings in the Cargo app meta', () => {
  it('starts from defaults before anything is saved', async () => {
    const { api } = buildFakeApi({});

    expect(await readAppSettings(api)).toEqual({
      sellerDescription: '',
      scores: defaultScoreSettings,
      alerts: { isEnabled: false, slackChannel: '', slackChannelLabel: '', timeZone: '' }
    });
  });

  it('reads each setting from its own key, filling missing score rules from defaults', async () => {
    const { api } = buildFakeApi({
      seller: { description: 'Payroll software for clinics.' },
      scores: { organization: { behaviorWeightPercent: 40 }, lead: { organizationPoints: 4 } },
      alerts: { isEnabled: true, slackChannel: 'sales team' }
    });

    const settings = await readAppSettings(api);

    expect(settings.sellerDescription).toBe('Payroll software for clinics.');
    expect(settings.scores.organization.behaviorWeightPercent).toBe(40);
    expect(settings.scores.lead.organizationPoints).toBe(4);
    expect(settings.scores.lead.windowDays).toBe(defaultScoreSettings.lead.windowDays);
    expect(settings.alerts).toEqual({
      isEnabled: true,
      slackChannel: 'sales team',
      slackChannelLabel: '',
      timeZone: ''
    });
  });

  it('writes only the settings given', async () => {
    const { api, writes } = buildFakeApi({});

    await writeAppSettings(api, { sellerDescription: 'Payroll software for clinics.' });

    expect(writes).toEqual([
      { key: 'seller', value: { description: 'Payroll software for clinics.' } }
    ]);
  });
});
