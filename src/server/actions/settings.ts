'use server';

import { settingsBody } from '../../lib/validators';
import type { ServerActionResult, Settings, SettingsUpdate } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

const missingSettingsMessage = 'We could not load your settings.';

export async function readSettingsAction(): Promise<ServerActionResult<Settings>> {
  return runCargoAction({
    run: (client) => client.getSettings(),
    messages: { success: 'Here are your settings.', missing: missingSettingsMessage },
    refreshesPage: false
  });
}

export async function saveSettings(update: SettingsUpdate): Promise<ServerActionResult<Settings>> {
  const parsed = parseActionInput(settingsBody, update);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.updateSettings(parsed.input),
    messages: { success: 'Saved.', missing: missingSettingsMessage },
    refreshesPage: true
  });
}
