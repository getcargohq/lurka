import 'server-only';
import type { Api } from '@cargo-ai/api';
import { listMomentsForSignals } from '../../../../lib/signals';
import type { ScoreInputs } from '../../../../types';
import { readAppSettings } from '../settings/appSettings';
import { listSignalsIn } from '../signals/signalModels';

const cacheMilliseconds = 30 * 1000;

type CachedScoreInputs = { loadedAt: number; scoreInputs: Promise<ScoreInputs> };

// Keyed by the API client, which is per workspace: one workspace's score
// rules never reach another's.
const cachedByApi = new WeakMap<Api, CachedScoreInputs>();

async function fetchScoreInputs(api: Api): Promise<ScoreInputs> {
  const [appSettings, modelsResult] = await Promise.all([
    readAppSettings(api),
    api.storage.model.all()
  ]);
  return {
    scoreSettings: appSettings.scores.organization,
    leadScoreSettings: appSettings.scores.lead,
    moments: listMomentsForSignals(listSignalsIn(modelsResult.models))
  };
}

export function loadScoreInputs(api: Api, now: number = Date.now()): Promise<ScoreInputs> {
  const cached = cachedByApi.get(api);
  if (cached !== undefined && now - cached.loadedAt <= cacheMilliseconds) {
    return cached.scoreInputs;
  }
  const scoreInputs = fetchScoreInputs(api);
  const entry = { loadedAt: now, scoreInputs };
  cachedByApi.set(api, entry);
  scoreInputs.catch(() => {
    if (cachedByApi.get(api) === entry) cachedByApi.delete(api);
  });
  return scoreInputs;
}

export function rememberScoreInputs(
  api: Api,
  scoreInputs: ScoreInputs,
  now: number = Date.now()
): void {
  cachedByApi.set(api, { loadedAt: now, scoreInputs: Promise.resolve(scoreInputs) });
}
