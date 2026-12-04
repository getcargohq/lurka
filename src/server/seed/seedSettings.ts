import { SEED_CONFIG } from '../../lib/lurkaConfig';
import { zodXHandle } from '../../lib/validators';
import { normalizeHandle } from '../../lib/xParsing';
import type { SeedSettings } from '../../types';
import { getCount, getSetting } from '../environment';

/**
 * Seeding's settings: off unless LURKA_SEED_ENABLED is `true`, then LURKA_SEED_HANDLES must name
 * at least one X handle. The list lives only in the environment, never in the repository.
 */
export function getSeedSettings(
  environment: Record<string, string | undefined> = process.env
): SeedSettings {
  if (getSetting(environment, 'LURKA_SEED_ENABLED') !== 'true') return { outcome: 'off' };
  const handles = parseSeedHandles(getSetting(environment, 'LURKA_SEED_HANDLES'));
  if (handles.length === 0) return { outcome: 'missing', names: ['LURKA_SEED_HANDLES'] };
  const hour = getCount(environment, 'LURKA_SEED_HOUR', SEED_CONFIG.hourUTC);
  return {
    outcome: 'on',
    handles,
    limits: {
      dailyReads: getCount(environment, 'LURKA_SEED_DAILY_READS', SEED_CONFIG.dailyReads),
      hourUTC: hour <= 23 ? hour : SEED_CONFIG.hourUTC
    }
  };
}

/** Handles separated by commas or spaces, with or without the @, once each, in order. */
export function parseSeedHandles(value: string): string[] {
  const handles = value
    .split(/[\s,]+/)
    .map(normalizeHandle)
    .filter((handle) => zodXHandle.safeParse(handle).success === true);
  return handles.filter((handle, index) => handles.indexOf(handle) === index);
}
