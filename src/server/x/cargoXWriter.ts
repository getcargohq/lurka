import 'server-only';
import type { XWriter } from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';
import type { ActionRunner } from '../pipeline/pipeline.types';

/**
 * Posts as the bot account through Cargo's X integration (`x.createPost`, `x.replyToPost`),
 * which acts in the browser session the account synced with Cargo's Chrome extension. X takes
 * these as the account's own, so a reply may go under a post that never mentioned it. Each
 * call runs once: a write that hangs may still have gone through. Neither action declares what
 * it answers, so the answer is not read.
 */
export function createCargoXWriter(runner: ActionRunner, syncedAccountID: string): XWriter {
  return {
    post: async (text) => {
      await runner.runConnectorOnce('x', 'createPost', { accountId: syncedAccountID, text });
    },
    reply: async (request) => {
      await runner.runConnectorOnce('x', 'replyToPost', {
        accountId: syncedAccountID,
        postId: request.postID,
        text: request.text
      });
    }
  };
}

/** The writer on the hosted workspace, where the bot account is synced. */
export function buildHostedXWriter(syncedAccountID: string): XWriter {
  const api = buildHostedApi();
  if (api === undefined) throw new Error('No hosted Cargo token is set to post on X with.');
  return createCargoXWriter(createCargoActionRunner(api), syncedAccountID);
}
