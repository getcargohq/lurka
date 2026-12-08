import { describe, expect, it } from 'vitest';
import type { AutocompleteOption } from '../../types';
import type { ActionRunner } from '../pipeline/pipeline.types';
import { createCargoXWriter } from './cargoXWriter';

// Shaped after what x.listAccounts answered on 2026-12-07: `<cargo user>:<x user id>` values,
// `@handle (who synced it)` labels.
const SYNCED_ACCOUNTS: AutocompleteOption[] = [
  { value: 'user-1:1001', label: '@founder (ada@lurka.example)' },
  { value: 'user-1:1002', label: '@Lurka (ada@lurka.example)' }
];

/**
 * The Cargo boundary: the synced accounts it lists, each lookup and write it is asked for, and a
 * refusal of any write that may be retried.
 */
function createFakeRunner(accounts: AutocompleteOption[] = SYNCED_ACCOUNTS) {
  const writes: { actionSlug: string; data: unknown }[] = [];
  const lookups: string[] = [];
  const runner: ActionRunner = {
    runConnector: async () => {
      throw new Error('A write must never go through the retrying call.');
    },
    runConnectorOnce: async (_integrationSlug, actionSlug, data) => {
      writes.push({ actionSlug, data });
      return {};
    },
    runAutocomplete: async (integrationSlug, slug) => {
      lookups.push(`${integrationSlug}.${slug}`);
      return accounts;
    },
    runTool: async () => ({}),
    getCreditsUsed: () => 0
  };
  return { runner, writes, lookups };
}

describe('the X writer', () => {
  it('posts and replies as the session synced for its handle, whatever its case', async () => {
    const { runner, writes } = createFakeRunner();
    const writer = createCargoXWriter(runner, 'lurka');

    await writer.post('Yesterday’s launches, read:');
    await writer.reply({ postID: '2000', text: '37 could buy.' });

    expect(writes).toEqual([
      {
        actionSlug: 'createPost',
        data: { accountId: 'user-1:1002', text: 'Yesterday’s launches, read:' }
      },
      {
        actionSlug: 'replyToPost',
        data: { accountId: 'user-1:1002', postId: '2000', text: '37 could buy.' }
      }
    ]);
  });

  it('looks the session up once, on the first write', async () => {
    const { runner, lookups } = createFakeRunner();
    const writer = createCargoXWriter(runner, 'lurka');

    expect(lookups).toEqual([]);
    await writer.post('One');
    await writer.post('Two');

    expect(lookups).toEqual(['x.listAccounts']);
  });

  it('never takes a session whose handle only starts like the bot’s', async () => {
    const { runner, writes } = createFakeRunner([
      { value: 'user-1:1003', label: '@lurka_fan (ada@lurka.example)' }
    ]);

    await expect(createCargoXWriter(runner, 'lurka').post('Hi')).rejects.toThrow(
      'No synced X session for @lurka'
    );
    expect(writes).toEqual([]);
  });

  it('passes on a write Cargo refused', async () => {
    const { runner } = createFakeRunner();
    runner.runConnectorOnce = async () => {
      throw new Error('x.replyToPost did not finish: replies are limited on this post');
    };

    await expect(
      createCargoXWriter(runner, 'lurka').reply({ postID: '2000', text: 'Hi' })
    ).rejects.toThrow('replies are limited');
  });
});
