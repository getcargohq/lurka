import { describe, expect, it } from 'vitest';
import { fetchEngagement } from './fetchEngagement';
import type { ActionRunner, PipelineDependencies } from './pipeline.types';
import { PostNotReadableError } from './postNotReadableError';

const POST_ID = '2123850834622742627';

function buildDependencies(failure: unknown): PipelineDependencies {
  const runner: ActionRunner = {
    runConnector: async () => {
      throw failure;
    },
    runConnectorOnce: async () => ({}),
    runAutocomplete: async () => [],
    runTool: async () => ({}),
    getCreditsUsed: () => 0
  };
  return { runner, waitForX: async () => {}, getNow: () => new Date() };
}

describe('fetchEngagement', () => {
  it('passes up Cargo refusing for want of credits, not as an unreadable post', async () => {
    const outOfCredits = {
      type: 'RequestError',
      reason: 'notEnoughCredits',
      message: 'No credits'
    };

    await expect(
      fetchEngagement(buildDependencies(outOfCredits), POST_ID, 500, () => {})
    ).rejects.toBe(outOfCredits);
  });

  it('calls the post unreadable when X does not return it', async () => {
    await expect(
      fetchEngagement(
        buildDependencies(new Error('x.getPostDetails did not finish: No post')),
        POST_ID,
        500,
        () => {}
      )
    ).rejects.toBeInstanceOf(PostNotReadableError);
  });
});
