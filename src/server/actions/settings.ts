'use server';

import { zodSellsToInput } from '../../lib/validators';
import type { ServerActionResult } from '../../types';
import { setDefaultSellsTo } from '../data/workspaceData';
import { describeActionError } from './describeActionError';
import { parseActionInput } from './parseActionInput';

/** Saves what the user sells, and to whom; empty goes back to a guess from each post. */
export async function saveSellsTo(input: unknown): Promise<ServerActionResult<string>> {
  const parsed = parseActionInput(zodSellsToInput, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  try {
    await setDefaultSellsTo(parsed.input);
    return { isOk: true, data: parsed.input };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}
