import { buildBoard } from '../../../lib/board';
import { toSummary } from '../../../lib/summary';
import type { Board, PostAnalysis, PublicResult, ReadPost } from '../../../types';
import { buildDemoAnalysis } from './people';
import { demoNow, demoPosts, launchPost, launchPostID, zeroPost, zeroPostID } from './posts';
import { simulateDemoRead } from './reading';

export { demoNow, launchPostID, zeroPostID };

export const demoOnlyMessage =
  'The demo reads two posts: our launch and a tips post. Run Lurka with Cargo to read any post.';

const demoAnalyses: PostAnalysis[] = demoPosts.map(buildDemoAnalysis);

const zeroAnalysis = buildDemoAnalysis(zeroPost);

/** Which posts the demo can answer publicly: the launch, and a post nobody could buy from. */
export function checkIsDemoPost(postID: string): boolean {
  return postID === launchPostID || postID === zeroPostID;
}

/**
 * A public answer on demo data. `startedAt` is when the visitor pasted the link: until the
 * demo's reading time is up it shows the reading screen. Any other post could not be read.
 */
export function getDemoPublicResult(
  postID: string,
  startedAt: number | null,
  now: number
): PublicResult {
  const analysis =
    postID === launchPostID
      ? demoAnalyses.find((entry) => entry.post.postID === postID)
      : postID === zeroPostID
        ? zeroAnalysis
        : undefined;
  if (analysis === undefined) {
    return { outcome: 'failed', reason: 'notReadable', message: demoOnlyMessage };
  }
  const summary = toSummary(analysis);
  return startedAt !== null
    ? simulateDemoRead(summary, startedAt, now)
    : { outcome: 'done', summary };
}

export function getDemoAnalysis(postID: string): PostAnalysis | undefined {
  return demoAnalyses.find((analysis) => analysis.post.postID === postID);
}

export function getDemoReadPosts(): ReadPost[] {
  return demoAnalyses.map((analysis) => ({
    post: analysis.post,
    buyerCount: analysis.breakdown.couldBuy,
    peopleCount: analysis.counts.people,
    engagedCount: analysis.counts.engaged,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  }));
}

export function getDemoBoard(): Board {
  return buildBoard(demoAnalyses, demoNow);
}

export { launchPost };
