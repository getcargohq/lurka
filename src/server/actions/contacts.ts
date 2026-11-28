'use server';

import { contactQuery } from '../../lib/validators';
import type { ContactDetail, ServerActionResult } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

export async function readContactAction(
  contactID: string
): Promise<ServerActionResult<ContactDetail>> {
  const parsed = parseActionInput(contactQuery, { contactID });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.getContact(parsed.input.contactID),
    messages: { success: 'Here is the person.', missing: 'We could not find that person.' },
    refreshesPage: false
  });
}
