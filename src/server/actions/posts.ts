'use server';

import { parseLinkedInShareLink, parsePostID } from '../../lib/postURL';
import { APP_POSTS_PATH, buildAppPostPath, buildResultPath } from '../../lib/routes';
import { zodPostURLInput, zodSellsToInput } from '../../lib/validators';
import type { ServerActionResult } from '../../types';
import { getFixtureAnalysis } from '../data/fixtures';
import { resolvePublicLinkedInLink, resolveWorkspaceLinkedInLink } from '../data/linkedInLinks';
import { refreshPublicRead, startPublicRead } from '../data/publicResults';
import { deleteWorkspacePost, getPostBusyMessage, startWorkspaceRead } from '../data/workspaceData';
import { isTestFixtures } from '../fixturesMode';
import { recordLoopEvent } from '../loopStats';
import { describeActionError } from './describeActionError';
import { parseActionInput } from './parseActionInput';

const NOT_A_POST_MESSAGE =
  'That is not a link to a post on X or LinkedIn. Paste one like x.com/name/status/123 or linkedin.com/feed/update/urn:li:activity:123.';

const LINKEDIN_NOT_FOUND_MESSAGE =
  'LinkedIn did not return that post. Deleted posts and posts shared with connections only cannot be read.';

const FIXTURE_BOARD_MESSAGE = 'Test fixtures have seven posts and read no other.';

/** Starts the public read of a post and answers the page that shows it. */
export async function checkPost(input: unknown): Promise<ServerActionResult<string>> {
  try {
    const postID = await getPastedPostID(input, resolvePublicLinkedInLink);
    if (postID.isOk === false) return postID;
    const started = await startPublicRead(postID.data);
    if (started.outcome === 'refused') return { isOk: false, message: started.message };
    await recordLoopEvent('checked');
    return {
      isOk: true,
      data: buildResultPath(postID.data)
    };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Reads an answered post again for its public page, as a new check of the visitor's day. */
export async function refreshPublicPost(input: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(input);
  if (postID.isOk === false) return postID;
  try {
    const started = await refreshPublicRead(postID.data);
    if (started.outcome === 'refused') return { isOk: false, message: started.message };
    if (started.outcome !== 'answered') await recordLoopEvent('checked');
    return { isOk: true, data: buildResultPath(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Checks a post in the signed-in user's own workspace and answers its page in the app. */
export async function checkPostInWorkspace(input: unknown): Promise<ServerActionResult<string>> {
  try {
    const postID = await getPastedPostID(input, resolveWorkspaceLinkedInLink);
    if (postID.isOk === false) return postID;
    if (isTestFixtures() === true && getFixtureAnalysis(postID.data) === undefined) {
      return { isOk: false, message: FIXTURE_BOARD_MESSAGE };
    }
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
  const parsedSellsTo = parseActionInput(zodSellsToInput, sellsTo);
  if (parsedSellsTo.outcome === 'notParsed') return parsedSellsTo.failure;
  try {
    await startWorkspaceRead(postID.data, parsedSellsTo.input !== '' ? parsedSellsTo.input : null);
    await recordLoopEvent('unlocked');
    return { isOk: true, data: buildAppPostPath(postID.data) };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

/** Reads a post again from X in the signed-in user's workspace, sorted for what it was before. */
export async function refreshPost(postIDInput: unknown): Promise<ServerActionResult<string>> {
  const postID = getPostID(postIDInput);
  if (postID.isOk === false) return postID;
  if (isTestFixtures() === true) return { isOk: true, data: buildAppPostPath(postID.data) };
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
  if (isTestFixtures() === true) return { isOk: false, message: 'Test fixtures keep their posts.' };
  try {
    const busy = await getPostBusyMessage(postID.data);
    if (busy !== null) return { isOk: false, message: busy };
    await deleteWorkspacePost(postID.data);
    return { isOk: true, data: APP_POSTS_PATH };
  } catch (error) {
    return { isOk: false, message: describeActionError(error) };
  }
}

function getPostID(input: unknown): ServerActionResult<string> {
  const parsed = parseActionInput(zodPostURLInput, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const postID = parsePostID(parsed.input);
  if (postID === null) return { isOk: false, message: NOT_A_POST_MESSAGE };
  return { isOk: true, data: postID };
}

/**
 * The post id in a pasted link. A LinkedIn link that names the post by its content id is looked
 * up first, since every read names a LinkedIn post by its activity id.
 */
async function getPastedPostID(
  input: unknown,
  resolveLinkedInLink: (shareURL: string) => Promise<string | null>
): Promise<ServerActionResult<string>> {
  const parsed = parseActionInput(zodPostURLInput, input);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const postID = parsePostID(parsed.input);
  if (postID !== null) return { isOk: true, data: postID };
  const shareURL = parseLinkedInShareLink(parsed.input);
  if (shareURL === null) return { isOk: false, message: NOT_A_POST_MESSAGE };
  const resolved = await resolveLinkedInLink(shareURL);
  if (resolved === null) return { isOk: false, message: LINKEDIN_NOT_FOUND_MESSAGE };
  return { isOk: true, data: resolved };
}
