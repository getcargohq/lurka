import { collectEngagers, keepQuotes, keepReplies, peopleCap } from '../../lib/engagement';
import { readRecords, readWrittenPost, readXPost, readXUser } from '../../lib/xParsing';
import type { PostEngagement } from '../../types';
import type { PipelineDependencies } from './pipeline.types';

export const postNotFoundMessage = 'X did not return that post. Check the link and try again.';

/** Asks for no more than the post says exists, and never past the people cap. */
function chooseLimit(count: number): number {
  return Math.min(peopleCap, Math.max(1, count));
}

async function readList(
  { runner, waitForX }: PipelineDependencies,
  actionSlug: string,
  postID: string,
  count: number
): Promise<unknown[]> {
  if (count <= 0) return [];
  await waitForX();
  return readRecords(
    await runner.runConnector('x', actionSlug, { tweetId: postID, limit: chooseLimit(count) })
  );
}

/**
 * The post and everyone who reposted, replied or quoted it. Likes are private on X, so
 * `getPostLikers` is never called. Replies older than the post and quotes of other posts
 * are dropped before anyone is judged.
 */
export async function readEngagement(
  dependencies: PipelineDependencies,
  postID: string
): Promise<PostEngagement> {
  await dependencies.waitForX();
  const post = readXPost(
    await dependencies.runner.runConnector('x', 'getPostDetails', { tweetId: postID })
  );
  if (post.postID === '') throw new Error(postNotFoundMessage);
  const [rawReposters, rawReplies, rawQuotes] = await Promise.all([
    readList(dependencies, 'getRetweeters', postID, post.repostCount),
    readList(dependencies, 'getPostComments', postID, post.replyCount),
    readList(dependencies, 'getQuoteTweets', postID, post.quoteCount)
  ]);
  const reposters = rawReposters.map(readXUser).filter((user) => user.handle !== '');
  const replies = keepReplies(rawReplies.map(readWrittenPost), post);
  const quotes = keepQuotes(rawQuotes.map(readWrittenPost), post.postID);
  return {
    post,
    reposters,
    replies,
    quotes,
    people: collectEngagers({ post, reposters, replies, quotes })
  };
}
