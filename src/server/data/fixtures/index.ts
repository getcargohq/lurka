import { buildBoard } from '../../../lib/board';
import type { Board, PostAnalysis, ReadPost } from '../../../types';
import { buildFixtureAnalysis } from './people';
import {
  FIXTURE_NOW,
  FIXTURE_POSTS,
  LAUNCH_POST_ID,
  LINKEDIN_POST,
  LINKEDIN_POST_ID,
  ZERO_POST,
  ZERO_POST_ID
} from './posts';

export { runFixtureRead } from './reading';
export { FIXTURE_NOW as fixtureNow, LAUNCH_POST_ID as launchPostID, ZERO_POST_ID as zeroPostID };

const FIXTURE_ANALYSES: PostAnalysis[] = FIXTURE_POSTS.map(buildFixtureAnalysis);

const ZERO_ANALYSIS = buildFixtureAnalysis(ZERO_POST);

const LINKEDIN_ANALYSIS = buildFixtureAnalysis(LINKEDIN_POST);

/** A post the signed-in fixtures hold, read in full. */
export function getFixtureAnalysis(postID: string): PostAnalysis | undefined {
  return FIXTURE_ANALYSES.find((analysis) => analysis.post.postID === postID);
}

/** What a public read of a fixture post finds: one of the user's posts, the zero-buyer one, or the LinkedIn one. */
export function getPublicFixture(postID: string): PostAnalysis | undefined {
  if (postID === ZERO_POST_ID) return ZERO_ANALYSIS;
  if (postID === LINKEDIN_POST_ID) return LINKEDIN_ANALYSIS;
  return getFixtureAnalysis(postID);
}

export function getFixtureReadPosts(): ReadPost[] {
  return FIXTURE_ANALYSES.map((analysis) => ({
    post: analysis.post,
    buyerCount: analysis.breakdown.couldBuy,
    peopleCount: analysis.counts.people,
    engagedCount: analysis.counts.engaged,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  }));
}

export function getFixtureBoard(): Board {
  return buildBoard(FIXTURE_ANALYSES, FIXTURE_NOW);
}
