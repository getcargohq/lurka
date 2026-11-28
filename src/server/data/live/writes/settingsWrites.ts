import 'server-only';
import { scheduleErrorMessage, syncAlertSchedule } from '../delivery/deliverySchedule';
import { rememberScoreInputs } from '../scores/scoreInputs';
import { writeAppSettings } from '../settings/appSettings';
import { mergeSettingsUpdate, pickChangedAppSettings } from '../settings/settingsUpdate';
import type { LiveWriteDependencies, SettingsWrites } from './writes.types';

export function createSettingsWrites({
  api,
  getSettings,
  getNow
}: LiveWriteDependencies): SettingsWrites {
  return {
    updateSettings: async (update) => {
      const current = await getSettings();
      const merged = mergeSettingsUpdate(current, update);
      await writeAppSettings(api, pickChangedAppSettings(current, merged));
      rememberScoreInputs(
        api,
        {
          scoreSettings: merged.scores.organization,
          leadScoreSettings: merged.scores.lead,
          moments: merged.moments
        },
        getNow().getTime()
      );
      if (update.alerts !== undefined) {
        try {
          await syncAlertSchedule(api, merged.alerts);
        } catch {
          throw new Error(scheduleErrorMessage);
        }
      }
      return merged;
    }
  };
}
