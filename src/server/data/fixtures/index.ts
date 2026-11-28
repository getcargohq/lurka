import { buildBoard } from '../../../lib/board';
import type { Board, PostAnalysis, ReadPost } from '../../../types';
import { buildFixtureAnalysis } from './people';
import { fixtureNow, fixturePosts, launchPostID, zeroPost, zeroPostID } from './posts';

export { runFixtureRead } from './reading';
export { fixtureNow, launchPostID, zeroPostID };

const fixtureAnalyses: PostAnalysis[] = fixturePosts.map(buildFixtureAnalysis);

const zeroAnalysis = buildFixtureAnalysis(zeroPost);

/** A post the signed-in fixtures hold, read in full. */
export function getFixtureAnalysis(postID: string): PostAnalysis | undefined {
  return fixtureAnalyses.find((analysis) => analysis.post.postID === postID);
}

/** What a public read of a fixture post finds: one of the user's posts, or the zero-buyer one. */
export function getPublicFixture(postID: string): PostAnalysis | undefined {
  return postID === zeroPostID ? zeroAnalysis : getFixtureAnalysis(postID);
}

export function getFixtureReadPosts(): ReadPost[] {
  return fixtureAnalyses.map((analysis) => ({
    post: analysis.post,
    buyerCount: analysis.breakdown.couldBuy,
    peopleCount: analysis.counts.people,
    engagedCount: analysis.counts.engaged,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  }));
}

export function getFixtureBoard(): Board {
  return buildBoard(fixtureAnalyses, fixtureNow);
}
