import { describe, expect, it } from 'vitest';
import type { ActionRunner } from '../pipeline/pipeline.types';
import { createCargoXWriter } from './cargoXWriter';

/** The Cargo boundary, recording each write and refusing any call that may be retried. */
function createFakeRunner() {
  const writes: { integrationSlug: string; actionSlug: string; data: unknown }[] = [];
  const runner: ActionRunner = {
    runConnector: async () => {
      throw new Error('A write must never go through the retrying call.');
    },
    runConnectorOnce: async (integrationSlug, actionSlug, data) => {
      writes.push({ integrationSlug, actionSlug, data });
      return {};
    },
    runTool: async () => ({}),
    getCreditsUsed: () => 0
  };
  return { runner, writes };
}

describe('the X writer', () => {
  it('posts on the timeline as the synced account', async () => {
    const { runner, writes } = createFakeRunner();

    await createCargoXWriter(runner, 'account-1').post('Yesterday’s launches, read:');

    expect(writes).toEqual([
      {
        integrationSlug: 'x',
        actionSlug: 'createPost',
        data: { accountId: 'account-1', text: 'Yesterday’s launches, read:' }
      }
    ]);
  });

  it('replies under any post as the synced account', async () => {
    const { runner, writes } = createFakeRunner();

    await createCargoXWriter(runner, 'account-1').reply({ postID: '2000', text: '37 could buy.' });

    expect(writes).toEqual([
      {
        integrationSlug: 'x',
        actionSlug: 'replyToPost',
        data: { accountId: 'account-1', postId: '2000', text: '37 could buy.' }
      }
    ]);
  });

  it('passes on a write Cargo refused', async () => {
    const { runner } = createFakeRunner();
    runner.runConnectorOnce = async () => {
      throw new Error('x.replyToPost did not finish: replies are limited on this post');
    };

    await expect(
      createCargoXWriter(runner, 'account-1').reply({ postID: '2000', text: 'Hi' })
    ).rejects.toThrow('replies are limited');
  });
});
