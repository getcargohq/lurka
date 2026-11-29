'use server';

import { zodContactRequest } from '../../lib/validators';
import type { ServerActionResult } from '../../types';
import { lookUpContact } from '../data/workspaceData';
import { describeActionError } from './describeActionError';
import { parseActionInput } from './parseActionInput';

/** Looks up someone's email or phone on the user's credits, only when they ask for it. */
export async function findContact(input: unknown): Promise<ServerActionResult<string>> {
  const parsed = parseActionInput(zodContactRequest, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  try {
    const lookup = await lookUpContact(parsed.input.handle, parsed.input.kind);
    return lookup.outcome === 'found'
      ? { isOk: true, data: lookup.value }
      : { isOk: false, message: lookup.message };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}
