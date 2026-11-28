import type { Api } from '@cargo-ai/api';
import { describe, expect, it, vi } from 'vitest';
import { defaultLeadScoreSettings, defaultOrganizationScoreSettings } from '../../../../lib/scores';
import { everyMomentFollowed } from '../settings/settings.fixtures';
import { loadScoreInputs, rememberScoreInputs } from './scoreInputs';

const storedScores = { organization: { behaviorWeightPercent: 40 } };

function buildFakeApi(readMeta: (key: string) => Promise<unknown>) {
  const get = vi.fn(readMeta);
  const api = {
    oauth: { meta: { get } },
    storage: { model: { all: async () => ({ models: [] }) } }
  } as unknown as Api;
  return { api, get };
}

describe('loadScoreInputs', () => {
  it('reads the app meta once and reuses it for 30 seconds', async () => {
    const { api, get } = buildFakeApi(async (key) => (key === 'scores' ? storedScores : undefined));

    const first = await loadScoreInputs(api, 5_000_000);
    const second = await loadScoreInputs(api, 5_030_000);
    await loadScoreInputs(api, 5_030_001);

    expect(first.scoreSettings.behaviorWeightPercent).toBe(40);
    expect(first.leadScoreSettings).toEqual(defaultLeadScoreSettings);
    expect(second).toBe(first);
    expect(get.mock.calls.filter(([key]) => key === 'scores')).toHaveLength(2);
  });

  it('uses the default score rules before a workspace stores any', async () => {
    const { api } = buildFakeApi(async () => undefined);

    expect((await loadScoreInputs(api, 1_000)).scoreSettings).toEqual(
      defaultOrganizationScoreSettings
    );
  });

  it('asks again on the next request when a read fails', async () => {
    let isFailing = true;
    const { api } = buildFakeApi(async (key) => {
      if (isFailing === true) throw new Error('Cargo is unavailable');
      return key === 'scores' ? storedScores : undefined;
    });

    await expect(loadScoreInputs(api, 9_000_000)).rejects.toThrow('Cargo is unavailable');
    isFailing = false;
    const scoreInputs = await loadScoreInputs(api, 9_000_001);

    expect(scoreInputs.scoreSettings.behaviorWeightPercent).toBe(40);
  });

  it('uses just-saved settings right away instead of reading again', async () => {
    const { api, get } = buildFakeApi(async (key) => (key === 'scores' ? storedScores : undefined));
    const saved = {
      scoreSettings: { ...defaultOrganizationScoreSettings, behaviorWeightPercent: 55 },
      leadScoreSettings: defaultLeadScoreSettings,
      moments: everyMomentFollowed
    };

    await loadScoreInputs(api, 12_000_000);
    const readCount = get.mock.calls.length;
    rememberScoreInputs(api, saved, 12_010_000);

    expect((await loadScoreInputs(api, 12_035_000)).scoreSettings.behaviorWeightPercent).toBe(55);
    expect(get.mock.calls.length).toBe(readCount);
  });
});
