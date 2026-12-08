import 'server-only';
import type { AutocompleteOption, XWriter } from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';
import type { ActionRunner } from '../pipeline/pipeline.types';

/**
 * Posts as the account `handle` through Cargo's X integration (`x.createPost`,
 * `x.replyToPost`), which acts in the browser session someone synced with Cargo's Chrome
 * extension. X takes these as the account's own, so a reply may go under a post that never
 * mentioned it. The session is found by handle in `x.listAccounts` on the first write, so a
 * fresh sync from anyone's browser is picked up without a setting. Each write runs once: one
 * that hangs may still have gone through. Neither action declares what it answers, so the
 * answer is not read.
 */
export function createCargoXWriter(runner: ActionRunner, handle: string): XWriter {
  const state: { accountID: Promise<string> | null } = { accountID: null };
  const getAccountID = (): Promise<string> => {
    if (state.accountID === null) {
      state.accountID = runner
        .runAutocomplete('x', 'listAccounts')
        .then((options) => findAccountID(options, handle));
    }
    return state.accountID;
  };
  return {
    post: async (text) => {
      await runner.runConnectorOnce('x', 'createPost', { accountId: await getAccountID(), text });
    },
    reply: async (request) => {
      await runner.runConnectorOnce('x', 'replyToPost', {
        accountId: await getAccountID(),
        postId: request.postID,
        text: request.text
      });
    }
  };
}

/** The writer on the hosted workspace, where the bot account is synced. */
export function buildHostedXWriter(handle: string): XWriter {
  const api = buildHostedApi();
  if (api === undefined) throw new Error('No hosted Cargo token is set to post on X with.');
  return createCargoXWriter(createCargoActionRunner(api), handle);
}

/**
 * The synced session of `handle`. Cargo labels each `@handle (who synced it)`, as seen on
 * 2026-12-07; the value is the syncing Cargo user and the account's X id, read as opaque.
 */
function findAccountID(options: AutocompleteOption[], handle: string): string {
  const wanted = `@${handle.toLowerCase()}`;
  const found = options.find((option) => {
    const label = option.label.toLowerCase();
    return label === wanted || label.startsWith(`${wanted} `) === true;
  });
  if (found === undefined) {
    throw new Error(
      `No synced X session for @${handle}: open x.com logged in as it, with Cargo's Chrome extension.`
    );
  }
  return found.value;
}
