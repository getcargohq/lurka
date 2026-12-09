import { describe, expect, it } from 'vitest';
import type { ActionRunner } from './pipeline.types';
import { resolveLinkedInPostID } from './resolveLinkedInPost';

const SHARE_URL = 'https://www.linkedin.com/feed/update/urn:li:ugcPost:7531920733443100001/';

/** Shaped like `enrichPost` answered on 2026-12-09 for a `ugcPost` address, with example text. */
const POST = {
  published_date: '2026-09-23T12:31:16.554Z',
  content_text: 'We launched our outbound workspace today.',
  linkedin_post_id: '7531920733443121152',
  linkedin_post_url: SHARE_URL,
  linkedin_original_post_url:
    'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152',
  full_name: 'Jane Example',
  linkedin_profile_url: 'https://www.linkedin.com/in/jane-example',
  linkedin_post_type: 'Original',
  reaction_count: 116,
  comment_count: 22,
  repost_count: 6
};

function buildRunner(answer: unknown, calls: unknown[] = []): ActionRunner {
  return {
    runConnector: async (integrationSlug, actionSlug, data) => {
      calls.push({ integrationSlug, actionSlug, data });
      if (answer instanceof Error) throw answer;
      if (typeof answer === 'object' && answer !== null && 'reason' in answer) throw answer;
      return answer;
    },
    runConnectorOnce: async () => ({}),
    runAutocomplete: async () => [],
    runTool: async () => ({}),
    getCreditsUsed: () => 0
  };
}

describe('resolveLinkedInPostID', () => {
  it('names a post pasted by its content id by its activity id', async () => {
    const calls: unknown[] = [];

    const postID = await resolveLinkedInPostID(buildRunner(POST, calls), SHARE_URL);

    expect(postID).toBe('li-7531920733443121152');
    expect(calls).toEqual([
      { integrationSlug: 'linkedin', actionSlug: 'enrichPost', data: { url: SHARE_URL } }
    ]);
  });

  it('answers null when LinkedIn does not return the post', async () => {
    expect(await resolveLinkedInPostID(buildRunner(new Error('Not found')), SHARE_URL)).toBeNull();
    expect(await resolveLinkedInPostID(buildRunner({}), SHARE_URL)).toBeNull();
  });

  it('passes up Cargo refusing for want of credits', async () => {
    const outOfCredits = {
      type: 'RequestError',
      reason: 'notEnoughCredits',
      message: 'No credits'
    };

    await expect(resolveLinkedInPostID(buildRunner(outOfCredits), SHARE_URL)).rejects.toBe(
      outOfCredits
    );
  });
});
