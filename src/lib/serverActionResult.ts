import type { ServerActionResult } from '../types';

export function readServerActionData<Data>(result: ServerActionResult<Data>): Data {
  if (result.isOk === false) throw new Error(result.message);
  return result.data;
}
