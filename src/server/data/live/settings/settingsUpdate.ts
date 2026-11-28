import 'server-only';
import type { Settings, SettingsUpdate } from '../../../../types';
import type { AppSettings } from './appSettings';

export function mergeSettingsUpdate(current: Settings, update: SettingsUpdate): Settings {
  return {
    ...current,
    alerts: { ...current.alerts, ...update.alerts },
    sellerDescription:
      update.sellerDescription !== undefined ? update.sellerDescription : current.sellerDescription,
    scores: { ...current.scores, ...update.scores }
  };
}

function isSame(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

/**
 * The meta keys whose value the save changes. The settings page sends every
 * choice on each save, so a key is written only when its value moved.
 */
export function pickChangedAppSettings(current: Settings, merged: Settings): Partial<AppSettings> {
  return {
    ...(merged.sellerDescription !== current.sellerDescription
      ? { sellerDescription: merged.sellerDescription }
      : {}),
    ...(isSame(merged.scores, current.scores) === false ? { scores: merged.scores } : {}),
    ...(isSame(merged.alerts, current.alerts) === false ? { alerts: merged.alerts } : {})
  };
}
