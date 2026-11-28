import type { ScoreSettings } from '../types';
import { scoreSettings } from './scoreValidators';

export function findScoreSettingsProblem(scores: ScoreSettings): string | null {
  const parsed = scoreSettings.safeParse(scores);
  if (parsed.success === true) return null;
  const issue = parsed.error.issues[0];
  return issue !== undefined ? issue.message : 'Check the values above.';
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value) === true) return value.map(sortKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])])
  );
}

function describeScoreSettings(scores: ScoreSettings): string {
  const parsed = scoreSettings.safeParse(scores);
  return JSON.stringify(sortKeys(parsed.success === true ? parsed.data : scores));
}

export function haveScoreSettingsChanged(saved: ScoreSettings, draft: ScoreSettings): boolean {
  return describeScoreSettings(saved) !== describeScoreSettings(draft);
}
