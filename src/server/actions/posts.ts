'use server';

import { parsePostID } from '../../lib/postURL';
import { appPostsPath, buildAppPostPath, buildResultPath } from '../../lib/routes';
import { postURLBody, sellsToBody } from '../../lib/validators';
import type { ServerActionResult } from '../../types';
import { getDemoAnalysis } from '../data/demo';
import { startPublicRead } from '../data/publicResults';
import { deleteWorkspacePost, getPostBusyMessage, startWorkspaceRead } from '../data/workspaceData';
import { isDemo } from '../mode';
import { describeActionError } from './describeActionError';
import { parseActionInput } from './parseActionInput';

const notAPostMessage = 'That is not a link to a post on X. Paste one like x.com/name/status/123.';

const demoBoardMessage =
  'The demo has the seven posts in your list. Run Lurka with Cargo to check any post.';

function getPostID(input: unknown): ServerActionResult<string> {
  const parsed = parseActionInput(postURLBody, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const postID = parsePostID(parsed.input);
  if (postID === null) return { isOk: false, message: notAPostMessage };
  return { isOk: true, data: postID };
}

/** Starts the public read of a post and answers the page that shows it. */
export async function checkPost(input: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(input);
  if (postID.isOk === false) return postID;
  try {
    const started = await startPublicRead(postID.data);
    if (started.outcome === 'refused') return { isOk: false, message: started.message };
    return {
      isOk: true,
      data: buildResultPath(postID.data, isDemo() === true ? Date.now() : null)
    };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Checks a post in the signed-in user's own workspace and answers its page in the app. */
export async function checkPostInWorkspace(input: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(input);
  if (postID.isOk === false) return postID;
  if (isDemo() === true && getDemoAnalysis(postID.data) === undefined) {
    return { isOk: false, message: demoBoardMessage };
  }
  try {
    await startWorkspaceRead(postID.data, null);
    return { isOk: true, data: buildAppPostPath(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/**
 * Unlocks a post in the signed-in user's workspace, sorted for `sellsTo` (empty uses the saved
 * "what you sell" when set, else what the public read inferred). Started by the post page when the workspace has not read it yet.
 */
export async function unlockPost(
  postIDInput: unknown,
  sellsTo: unknown
): Promise<ServerActionResult<string>> {
  const postID = getPostID(postIDInput);
  if (postID.isOk === false) return postID;
  const parsedSellsTo = parseActionInput(sellsToBody, sellsTo);
  if (parsedSellsTo.outcome === 'notParsed') return parsedSellsTo.failure;
  try {
    await startWorkspaceRead(postID.data, parsedSellsTo.input !== '' ? parsedSellsTo.input : null);
    return { isOk: true, data: buildAppPostPath(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Reads a post again from X in the signed-in user's workspace, sorted for what it was before. */
export async function refreshPost(postIDInput: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(postIDInput);
  if (postID.isOk === false) return postID;
  if (isDemo() === true) return { isOk: true, data: buildAppPostPath(postID.data) };
  try {
    const busy = await getPostBusyMessage(postID.data);
    if (busy !== null) return { isOk: false, message: busy };
    await startWorkspaceRead(postID.data, null, true);
    return { isOk: true, data: buildAppPostPath(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Deletes a post from the signed-in user's workspace and answers the Posts page. */
export async function deletePost(postIDInput: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(postIDInput);
  if (postID.isOk === false) return postID;
  if (isDemo() === true) return { isOk: false, message: 'The demo keeps its posts.' };
  try {
    const busy = await getPostBusyMessage(postID.data);
    if (busy !== null) return { isOk: false, message: busy };
    await deleteWorkspacePost(postID.data);
    return { isOk: true, data: appPostsPath };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}
