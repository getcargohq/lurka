'use server';

import { personalDailyListBody } from '../../lib/validators';
import type { PersonalDailyList, ServerActionResult } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

/** Saves the signed-in person's daily list: on or off, their hour, and where it goes. */
export async function savePersonalDailyList(
  input: unknown
): Promise<ServerActionResult<PersonalDailyList>> {
  const parsed = parseActionInput(personalDailyListBody, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.savePersonalDailyList(parsed.input),
    messages: { success: 'Daily list saved.', missing: 'We could not save your daily list.' },
    refreshesPage: true
  });
}
