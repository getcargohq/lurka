import { collectEngagers, getListLimit, keepQuotes, keepReplies } from '../../lib/engagement';
import { getPlatform } from '../../lib/platform';
import { parseRecords } from '../../lib/records';
import { findPostInComments, parseWrittenPost, parseXPost, parseXUser } from '../../lib/xParsing';
import type { PostEngagement, SourcePost } from '../../types';
import { checkIsOutOfCredits } from '../cargo/outOfCredits';
import { fetchLinkedInEngagement } from './fetchLinkedInEngagement';
import type { PipelineDependencies } from './pipeline.types';
import { PostNotReadableError } from './postNotReadableError';

const POST_NOT_READABLE_MESSAGE =
  'X did not return that post. Deleted, private and protected posts cannot be read.';

/**
 * The post and everyone who engaged with it. A LinkedIn post goes to its own reader; an X post
 * reads its reposts, replies and quotes at once. Likes are private on X, so `getPostLikers` is
 * never called. Replies older than the post and quotes of other posts are dropped before anyone
 * is sorted.
 */
export async function fetchEngagement(
  dependencies: PipelineDependencies,
  postID: string,
  sortCap: number,
  onPost: (post: SourcePost) => void
): Promise<PostEngagement> {
  if (getPlatform(postID) === 'linkedin') {
    return fetchLinkedInEngagement(dependencies, postID, sortCap, onPost);
  }
  const post = await fetchPost(dependencies, postID);
  onPost(post);
  // One list X will not give (on 2026-11-29 quotes hung twice in a row) should not sink the
  // check: it goes on with the lists that answered, and fails only when none did.
  const lists = await Promise.allSettled([
    fetchList(dependencies, 'getRetweeters', postID, post.repostCount),
    fetchList(dependencies, 'getPostComments', postID, post.replyCount),
    fetchList(dependencies, 'getQuoteTweets', postID, post.quoteCount)
  ]);
  const failed = lists.flatMap((list) => (list.status === 'rejected' ? [list.reason] : []));
  if (failed.length === lists.length) throw failed[0];
  for (const reason of failed) {
    console.warn(`A list of people who engaged was skipped: ${String(reason)}`);
  }
  const [reposterList, replyList, quoteList] = lists;
  const rawReposters = reposterList.status === 'fulfilled' ? reposterList.value : [];
  const rawReplies = replyList.status === 'fulfilled' ? replyList.value : [];
  const rawQuotes = quoteList.status === 'fulfilled' ? quoteList.value : [];
  const reposters = rawReposters.map(parseXUser).filter((user) => user.handle !== '');
  const replies = keepReplies(rawReplies.map(parseWrittenPost), post);
  const quotes = keepQuotes(rawQuotes.map(parseWrittenPost), post.postID);
  return {
    post,
    repostCount: reposters.length,
    replyCount: replies.length,
    quoteCount: quotes.length,
    people: collectEngagers({ post, reposters, reactors: [], comments: [], replies, quotes }),
    unreadCount: 0
  };
}

/**
 * `getPostDetails`, and when it fails or answers without the post (it answered "No post" for
 * every post on 2026-11-28), the post as the first item of `getPostComments`. Cargo refusing
 * for want of credits is not X failing, so it goes up as it is rather than as unreadable.
 */
async function fetchPost(dependencies: PipelineDependencies, postID: string): Promise<SourcePost> {
  const { runner, waitForX } = dependencies;
  await waitForX();
  const details = await runner
    .runConnector('x', 'getPostDetails', { tweetId: postID })
    .then(parseXPost)
    .catch((error: unknown) => {
      if (checkIsOutOfCredits(error) === true) throw error;
      return null;
    });
  if (details !== null && details.postID === postID) return details;
  await waitForX();
  const comments = await runner
    .runConnector('x', 'getPostComments', { tweetId: postID, limit: 5 })
    .then(parseRecords)
    .catch((error: unknown) => {
      if (checkIsOutOfCredits(error) === true) throw error;
      return [];
    });
  const fromComments = findPostInComments(comments, postID);
  if (fromComments === null) throw new PostNotReadableError(POST_NOT_READABLE_MESSAGE);
  return fromComments;
}

async function fetchList(
  { runner, waitForX }: PipelineDependencies,
  actionSlug: string,
  postID: string,
  count: number
): Promise<unknown[]> {
  if (count <= 0) return [];
  await waitForX();
  return parseRecords(
    await runner.runConnector('x', actionSlug, { tweetId: postID, limit: getListLimit(count) })
  );
}
