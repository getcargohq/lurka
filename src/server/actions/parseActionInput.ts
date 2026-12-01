import 'server-only';
import type { z } from 'zod';
import type { ParsedActionInput } from '../../types';

const UNREADABLE_INPUT_MESSAGE = 'We could not read that request.';

export function parseActionInput<Input>(
  schema: z.ZodType<Input>,
  input: unknown
): ParsedActionInput<Input> {
  const parsed = schema.safeParse(input);
  if (parsed.success === true) return { outcome: 'parsed', input: parsed.data };
  const [firstIssue] = parsed.error.issues;
  const message = firstIssue === undefined ? UNREADABLE_INPUT_MESSAGE : firstIssue.message;
  return { outcome: 'notParsed', failure: { isOk: false, message } };
}
