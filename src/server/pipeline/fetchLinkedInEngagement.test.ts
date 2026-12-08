import { describe, expect, it } from 'vitest';
import { getAt } from '../../lib/testFixtures';
import { fetchEngagement } from './fetchEngagement';
import type { ActionRunner, PipelineDependencies } from './pipeline.types';
import { PostNotReadableError } from './postNotReadableError';

const POST_ID = 'li-7531920733443121152';

/** Shaped like `enrichPost` answered on 2026-12-04, with example people. */
const POST = {
  published_date: '2026-11-27T03:23:59.173Z',
  content_text: 'We launched our outbound workspace today.',
  linkedin_post_id: '7531920733443121152',
  linkedin_post_url: 'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152',
  full_name: 'Jane Example',
  linkedin_profile_url: 'https://www.linkedin.com/in/jane-example',
  linkedin_profile_id: 530265005,
  linkedin_post_type: 'Original',
  reaction_count: 3,
  comment_count: 2,
  repost_count: 1
};

/** Shaped like `enrichProfile`: the author's member id is what their reactions carry. */
const AUTHOR_PROFILE = {
  urn: 'ACoAAAuthorExample0001',
  full_name: 'Jane Example',
  headline: 'Head of Sales at Northfold, outbound for B2B teams',
  location: 'Paris, France',
  profile_image_url: 'https://media.licdn.com/dms/image/example-author.jpg',
  follower_count: 15358,
  company_website: 'https://northfold.example'
};

const person = (
  urn: string,
  name: string,
  headline: string,
  url: string,
  image: string | null
) => ({
  headline,
  linkedin_url: url,
  name,
  urn,
  image_url: image
});

/** Reactions carry the member id in the profile link, and no photo. */
const REACTIONS = [
  {
    following_state: null,
    reactor: person(
      'ACoAABuyerExample0001',
      'Sam Buyer',
      'VP Sales at Ledgerline',
      'https://www.linkedin.com/in/ACoAABuyerExample0001',
      null
    ),
    type: 'LIKE'
  },
  {
    following_state: null,
    reactor: person(
      'ACoAAQuietExample0002',
      'Quinn Quiet',
      'Head of Growth',
      'https://www.linkedin.com/in/ACoAAQuietExample0002',
      null
    ),
    type: 'PRAISE'
  },
  {
    following_state: null,
    reactor: person(
      'ACoAAAuthorExample0001',
      'Jane Example',
      'Head of Sales at Northfold',
      'https://www.linkedin.com/in/ACoAAAuthorExample0001',
      null
    ),
    type: 'LIKE'
  }
];

/** Comments carry the chosen profile name and a photo; replies sit under their comment. */
const COMMENTS = [
  {
    annotation: null,
    commenter: person(
      'ACoAABuyerExample0001',
      'Sam Buyer',
      'VP Sales at Ledgerline',
      'https://www.linkedin.com/in/sam-buyer',
      'https://media.licdn.com/dms/image/example-sam.jpg'
    ),
    created_at: 1795802966132,
    created_datetime: '2026-11-27 18:09:26',
    permalink: 'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152',
    pinned: false,
    replies: [
      {
        commenter: person(
          'ACoAAAuthorExample0001',
          'Jane Example',
          'Head of Sales at Northfold',
          'https://www.linkedin.com/in/jane-example',
          null
        ),
        created_at: 1795803966132,
        created_datetime: '2026-11-27 18:26:06',
        text: 'Thanks Sam, happy to show you.'
      }
    ],
    text: 'Does it sync with our CRM?',
    thread_urn: null
  }
];

function buildDependencies(answers: Record<string, unknown>, calls: string[] = []) {
  const runner: ActionRunner = {
    runConnector: async (integrationSlug, actionSlug) => {
      calls.push(`${integrationSlug}.${actionSlug}`);
      const answer = answers[actionSlug];
      if (answer instanceof Error) throw answer;
      return answer;
    },
    runConnectorOnce: async () => ({}),
    runAutocomplete: async () => [],
    runTool: async () => ({}),
    getCreditsUsed: () => 0
  };
  const dependencies: PipelineDependencies = {
    runner,
    waitForX: async () => {},
    getNow: () => new Date()
  };
  return dependencies;
}

describe('reading a LinkedIn post', () => {
  it('meets reactions and comments by member id, and drops the author', async () => {
    const engagement = await fetchEngagement(
      buildDependencies({
        enrichPost: POST,
        enrichProfile: AUTHOR_PROFILE,
        searchPostReactions: REACTIONS,
        searchPostComments: COMMENTS
      }),
      POST_ID,
      500,
      () => {}
    );

    expect(engagement.post.postID).toBe(POST_ID);
    expect(engagement.post.author.handle).toBe('li-jane-example');
    expect(engagement.post.author.bio).toBe(AUTHOR_PROFILE.headline);
    expect(engagement.people.map((engager) => engager.user.handle)).toEqual([
      'li-ACoAABuyerExample0001',
      'li-ACoAAQuietExample0002'
    ]);
    const buyer = getAt(engagement.people, 0);
    expect(buyer.engagements.map((item) => item.kind)).toEqual(['comment', 'reaction']);
    expect(buyer.user.bio).toBe('VP Sales at Ledgerline');
    expect(buyer.user.profileImageURL).toBe('https://media.licdn.com/dms/image/example-sam.jpg');
    expect(engagement.repostCount).toBe(2);
    expect(engagement.replyCount).toBe(1);
    expect(engagement.unreadCount).toBe(0);
  });

  it('counts reactions past what the read can sort instead of reading them', async () => {
    const calls: string[] = [];
    const engagement = await fetchEngagement(
      buildDependencies(
        {
          enrichPost: { ...POST, reaction_count: 900 },
          enrichProfile: AUTHOR_PROFILE,
          searchPostComments: COMMENTS
        },
        calls
      ),
      POST_ID,
      500,
      () => {}
    );

    expect(calls).not.toContain('linkedin.searchPostReactions');
    expect(engagement.unreadCount).toBe(900);
    expect(engagement.people.map((engager) => engager.user.handle)).toEqual([
      'li-ACoAABuyerExample0001'
    ]);
  });

  it('still answers when the author profile cannot be read', async () => {
    const engagement = await fetchEngagement(
      buildDependencies({
        enrichPost: POST,
        enrichProfile: new Error('linkedin.enrichProfile did not finish'),
        searchPostReactions: REACTIONS,
        searchPostComments: COMMENTS
      }),
      POST_ID,
      500,
      () => {}
    );

    expect(engagement.post.author.name).toBe('Jane Example');
    expect(engagement.people.map((engager) => engager.user.handle)).toContain(
      'li-ACoAABuyerExample0001'
    );
  });

  it('calls the post unreadable when LinkedIn does not return it', async () => {
    await expect(
      fetchEngagement(
        buildDependencies({ enrichPost: new Error('linkedin.enrichPost did not finish') }),
        POST_ID,
        500,
        () => {}
      )
    ).rejects.toBeInstanceOf(PostNotReadableError);
  });
});
