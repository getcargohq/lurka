import { collectEngagers } from '../../lib/engagement';
import {
  addLinkedInProfile,
  getCommenterProfileNames,
  parseLinkedInComments,
  parseLinkedInPost,
  parseLinkedInReactors
} from '../../lib/linkedInParsing';
import { buildProfileURL, getLinkedInID } from '../../lib/platform';
import { buildPostURL } from '../../lib/postURL';
import { parseRecords } from '../../lib/xParsing';
import type { PostEngagement, SourcePost } from '../../types';
import { checkIsOutOfCredits } from '../cargo/outOfCredits';
import type { PipelineDependencies } from './pipeline.types';
import { PostNotReadableError } from './postNotReadableError';

const POST_NOT_READABLE_MESSAGE =
  'LinkedIn did not return that post. Deleted posts and posts shared with connections only cannot be read.';

/**
 * A LinkedIn post and everyone who reacted to or commented on it. Reactions are public on
 * LinkedIn, so they stand where X's reposts do. `searchPostReactions` reads every reaction at
 * 0.05 credits each and takes no limit, so a post with more reactions than this read can sort
 * is answered from its commenters, and the reactions are counted rather than read. The
 * author's profile (0.25 credits) gives the headline and website who they sell to is inferred
 * from, and the member id their own reactions carry; their own comments are found by the
 * profile name comments carry.
 */
export async function fetchLinkedInEngagement(
  { runner }: PipelineDependencies,
  postID: string,
  sortCap: number,
  onPost: (post: SourcePost) => void
): Promise<PostEngagement> {
  const linkedInPost = await runner
    .runConnector('linkedin', 'enrichPost', { url: buildPostURL('', postID) })
    .then(parseLinkedInPost)
    .catch((error: unknown) => {
      if (checkIsOutOfCredits(error) === true) throw error;
      return null;
    });
  if (linkedInPost === null || linkedInPost.postID !== postID) {
    throw new PostNotReadableError(POST_NOT_READABLE_MESSAGE);
  }
  onPost(linkedInPost);
  const profile = runner
    .runConnector('linkedin', 'enrichProfile', {
      linkedinUrl: buildProfileURL(linkedInPost.author.handle)
    })
    .then((value) => addLinkedInProfile(linkedInPost.author, value))
    .catch((error: unknown) => {
      if (checkIsOutOfCredits(error) === true) throw error;
      return { author: linkedInPost.author, memberHandle: '' };
    });
  const urn = `urn:li:activity:${getLinkedInID(postID)}`;
  const shouldReadReactions = linkedInPost.repostCount > 0 && linkedInPost.repostCount <= sortCap;
  const [{ author, memberHandle }, lists] = await Promise.all([
    profile,
    Promise.allSettled([
      shouldReadReactions === true
        ? runner.runConnector('linkedin', 'searchPostReactions', { urn, type: 'ALL' })
        : Promise.resolve([]),
      linkedInPost.replyCount > 0
        ? runner.runConnector('linkedin', 'searchPostComments', { urn, sortBy: 'Most relevant' })
        : Promise.resolve([])
    ])
  ]);
  const failed = lists.flatMap((list) => (list.status === 'rejected' ? [list.reason] : []));
  if (failed.length === lists.length) throw failed[0];
  for (const reason of failed) {
    console.warn(`A list of people who engaged was skipped: ${String(reason)}`);
  }
  const [reactionList, commentList] = lists;
  const reactionRecords =
    reactionList.status === 'fulfilled' ? parseRecords(reactionList.value) : [];
  const commentRecords = commentList.status === 'fulfilled' ? parseRecords(commentList.value) : [];
  const authorName = getLinkedInID(linkedInPost.author.handle);
  const authorHandles = new Set(
    [...getCommenterProfileNames(commentRecords)]
      .filter(([, name]) => name === authorName)
      .map(([handle]) => handle)
  );
  if (memberHandle !== '') authorHandles.add(memberHandle);
  const isNotAuthor = (handle: string) => authorHandles.has(handle) === false;
  const reactors = parseLinkedInReactors(reactionRecords).filter((user) =>
    isNotAuthor(user.handle)
  );
  const comments = parseLinkedInComments(commentRecords).filter(
    (comment) => comment.author.handle !== '' && isNotAuthor(comment.author.handle)
  );
  return {
    post: { ...linkedInPost, author },
    repostCount: reactors.length,
    replyCount: comments.length,
    quoteCount: 0,
    people: collectEngagers({
      post: linkedInPost,
      reposters: [],
      reactors,
      comments,
      replies: [],
      quotes: []
    }),
    unreadCount: shouldReadReactions === true ? 0 : linkedInPost.repostCount
  };
}
