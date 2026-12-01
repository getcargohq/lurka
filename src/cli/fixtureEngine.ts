import { fixtureNow, getPublicFixture } from '../server/data/fixtures';
import { getFixtureProgress } from '../server/data/fixtures/reading';
import { PostNotReadableError } from '../server/pipeline/postNotReadableError';
import type { CheckEngine, PostAnalysis } from '../types';

const NOT_A_FIXTURE_MESSAGE = 'Test fixtures have seven posts and read no other.';

/**
 * The test fixtures, when `LURKA_TEST_FIXTURES=true`: the same posts the app's end-to-end suite
 * reads, answered at once, with no network and no credits.
 */
export function createFixtureEngine(): CheckEngine {
  return {
    kind: 'fixtures',
    preview: async (postID, sortCap) => {
      const analysis = getFixture(postID);
      return {
        post: analysis.post,
        engagedCount: analysis.counts.engaged,
        sortedCount: Math.min(analysis.counts.engaged, sortCap)
      };
    },
    check: async (postID, options) => {
      const analysis = getFixture(postID);
      options.onProgress(getFixtureProgress(analysis, 0.5));
      return analysis;
    },
    save: async () => ({ outcome: 'skipped', message: 'Test fixtures save nothing.' }),
    findEmails: async (people, onAnswer) => {
      for (const person of people.filter((candidate) => candidate.emailStatus === 'pending')) {
        await onAnswer(person.handle, '');
      }
    },
    getNow: () => fixtureNow
  };
}

function getFixture(postID: string): PostAnalysis {
  const analysis = getPublicFixture(postID);
  if (analysis === undefined) throw new PostNotReadableError(NOT_A_FIXTURE_MESSAGE);
  return analysis;
}
