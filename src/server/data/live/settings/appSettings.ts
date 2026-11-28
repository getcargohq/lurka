import 'server-only';
import type { Api } from '@cargo-ai/api';
import { readLeadScoreSettings, readOrganizationScoreSettings } from '../../../../lib/scores';
import type { Alerts, ScoreSettings } from '../../../../types';

/**
 * The settings Tiltly keeps in its Cargo app meta, one key each so a
 * save writes only what changed. Signals live on their Cargo models and the
 * moments follow them, so neither is here.
 */
export type AppSettings = {
  sellerDescription: string;
  scores: ScoreSettings;
  alerts: Alerts;
};

const appSettingKeys = {
  seller: 'seller',
  scores: 'scores',
  alerts: 'alerts'
} as const;

export async function readAppSettings(api: Api): Promise<AppSettings> {
  const [seller, scores, alerts] = await Promise.all([
    api.oauth.meta.get(appSettingKeys.seller),
    api.oauth.meta.get(appSettingKeys.scores),
    api.oauth.meta.get(appSettingKeys.alerts)
  ]);
  const storedScores = asObject(scores);
  return {
    sellerDescription: readText(asObject(seller).description),
    scores: {
      organization: readOrganizationScoreSettings(asObject(storedScores.organization)),
      lead: readLeadScoreSettings(asObject(storedScores.lead))
    },
    alerts: readAlerts(asObject(alerts))
  };
}

/** Writes the settings given, each under its own key, and nothing else. */
export async function writeAppSettings(api: Api, changes: Partial<AppSettings>): Promise<void> {
  const writes: Promise<void>[] = [];
  if (changes.sellerDescription !== undefined) {
    writes.push(
      api.oauth.meta.set({
        key: appSettingKeys.seller,
        value: { description: changes.sellerDescription }
      })
    );
  }
  if (changes.scores !== undefined) {
    writes.push(api.oauth.meta.set({ key: appSettingKeys.scores, value: changes.scores }));
  }
  if (changes.alerts !== undefined) {
    writes.push(api.oauth.meta.set({ key: appSettingKeys.alerts, value: changes.alerts }));
  }
  await Promise.all(writes);
}

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && Array.isArray(value) === false
    ? (value as Record<string, unknown>)
    : {};
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readStoredText(stored: Record<string, unknown>, key: string, fallback: string): string {
  const value = stored[key];
  return typeof value === 'string' ? value : fallback;
}

function readStoredBoolean(
  stored: Record<string, unknown>,
  key: string,
  fallback: boolean
): boolean {
  const value = stored[key];
  return typeof value === 'boolean' ? value : fallback;
}

/** Alerts from what was stored, each missing field at its default. */
export function readAlerts(stored: Record<string, unknown>): Alerts {
  return {
    isEnabled: readStoredBoolean(stored, 'isEnabled', false),
    slackChannel: readStoredText(stored, 'slackChannel', ''),
    slackChannelLabel: readStoredText(stored, 'slackChannelLabel', ''),
    timeZone: readStoredText(stored, 'timeZone', '')
  };
}
