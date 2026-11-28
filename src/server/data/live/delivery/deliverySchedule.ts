import 'server-only';
import type { Api } from '@cargo-ai/api';
import { alertsToolName, chooseAlertTriggers } from '../../../../lib/delivery';
import type { Alerts } from '../../../../types';

export const scheduleErrorMessage =
  'Your choices are saved, but alerts did not update. Save again in a minute.';

type ToolTrigger = {
  name: string;
  cron: string;
  data: Record<string, unknown>;
};

function describeTriggers(triggers: ToolTrigger[]): string {
  return JSON.stringify(
    triggers.map((trigger) => ({ name: trigger.name, cron: trigger.cron, data: trigger.data }))
  );
}

// The alerts workflow can't read the app's settings, so each save writes them into the tool's
// trigger: a trigger passes its data to the workflow as input.
export async function syncAlertSchedule(api: Api, alerts: Alerts): Promise<void> {
  const triggers = chooseAlertTriggers(alerts);
  const { tools } = await api.orchestration.tool.all();
  for (const tool of tools) {
    if (tool.name !== alertsToolName) continue;
    if (describeTriggers(tool.triggers) === describeTriggers(triggers)) continue;
    await api.orchestration.tool.update({
      uuid: tool.uuid,
      triggers: triggers.map((trigger) => ({ ...trigger, description: null, type: 'cron' }))
    });
  }
}
