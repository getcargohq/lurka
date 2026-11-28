'use server';

import { z } from 'zod';
import { signalDraft, signalID } from '../../lib/signals';
import type { ServerActionResult, Settings, SignalDraft } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

const missingSettingsMessage = 'We could not load your settings.';

const saveSignalInput = z.object({ draft: signalDraft, signalID: signalID.nullable() });

export async function saveSignalAction(
  draft: SignalDraft,
  id: string | null
): Promise<ServerActionResult<Settings>> {
  const parsed = parseActionInput(saveSignalInput, { draft, signalID: id });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const { input } = parsed;
  return runCargoAction({
    run: async (client) => {
      await client.saveSignal(input.draft, input.signalID);
      return client.getSettings();
    },
    messages: {
      success: input.signalID === null ? 'Signal added.' : 'Signal saved.',
      missing: missingSettingsMessage
    },
    refreshesPage: true
  });
}

export async function removeSignalAction(id: string): Promise<ServerActionResult<Settings>> {
  const parsed = parseActionInput(signalID, id);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const { input } = parsed;
  return runCargoAction({
    run: async (client) => {
      await client.removeSignal(input);
      return client.getSettings();
    },
    messages: { success: 'Signal removed.', missing: missingSettingsMessage },
    refreshesPage: true
  });
}
