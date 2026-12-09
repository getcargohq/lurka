import { parseLinkedInPost } from '../../lib/linkedInParsing';
import { parsePostID } from '../../lib/postURL';
import { checkIsOutOfCredits } from '../cargo/outOfCredits';
import type { ActionRunner } from './pipeline.types';

/**
 * The post id of a LinkedIn post pasted by its content id, as its activity id, which every
 * later read names it by: `enrichPost` takes the content address and answers the activity id
 * (observed on 2026-12-09). Null when LinkedIn does not return the post.
 */
export async function resolveLinkedInPostID(
  runner: ActionRunner,
  shareURL: string
): Promise<string | null> {
  const post = await runner
    .runConnector('linkedin', 'enrichPost', { url: shareURL })
    .then(parseLinkedInPost)
    .catch((error: unknown) => {
      if (checkIsOutOfCredits(error) === true) throw error;
      return null;
    });
  if (post === null || post.postID === '') return null;
  return parsePostID(post.postID);
}
