'use server';

import { parsePostID } from '../../lib/postURL';
import { postURLBody, sellsToBody } from '../../lib/validators';
import type { ServerActionResult } from '../../types';
import { startPublicRead } from '../data/publicResults';
import { sendPostBuyersToCRM, startWorkspaceRead } from '../data/workspaceData';
import { describeActionError } from './describeActionError';
import { parseActionInput } from './parseActionInput';

const notAPostMessage = 'That is not a link to an X post. Paste one like x.com/name/status/123.';

function readPostID(input: unknown): ServerActionResult<string> {
  const parsed = parseActionInput(postURLBody, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const postID = parsePostID(parsed.input);
  if (postID === null) return { isOk: false, message: notAPostMessage };
  return { isOk: true, data: postID };
}

/** Starts the public read of a post and answers its id, for its result page. */
export async function findBuyers(input: unknown): Promise<ServerActionResult<string>> {
  const postID = readPostID(input);
  if (postID.isOk === false) return postID;
  try {
    const started = await startPublicRead(postID.data);
    if (started.outcome === 'refused') return { isOk: false, message: started.message };
    return postID;
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/**
 * Unlocks a post's list in the signed-in person's workspace, judged for `sellsTo` (empty
 * keeps what the public read inferred), and answers its id.
 */
export async function unlockBuyers(
  input: unknown,
  sellsTo: unknown
): Promise<ServerActionResult<string>> {
  const postID = readPostID(input);
  if (postID.isOk === false) return postID;
  const parsedSellsTo = parseActionInput(sellsToBody, sellsTo);
  if (parsedSellsTo.outcome === 'notParsed') return parsedSellsTo.failure;
  try {
    await startWorkspaceRead(postID.data, parsedSellsTo.input !== '' ? parsedSellsTo.input : null);
    return postID;
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Sends a post's buyers with a work email to the workspace's CRM. Answers how many were added. */
export async function sendToCRM(input: unknown): Promise<ServerActionResult<number>> {
  const postID = readPostID(input);
  if (postID.isOk === false) return postID;
  try {
    return { isOk: true, data: await sendPostBuyersToCRM(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}
