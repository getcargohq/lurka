import { NoAnswerError, runWithRetry } from '../../lib/concurrency';
import { checkHasAnswers } from '../../lib/jev';
import { parseLinkedInActivity } from '../../lib/linkedInParsing';
import { PROMOTER_CONFIG } from '../../lib/lurkaConfig';
import { buildProfileURL, getHandlePlatform } from '../../lib/platform';
import {
  buildPromoterQuestions,
  buildPromoterState,
  decidePromoter,
  getRecentActivity,
  NOT_CHECKED
} from '../../lib/promoter';
import { parseRecords, parseWrittenPost } from '../../lib/xParsing';
import type { PromoterCheck, XUser, XWrittenPost } from '../../types';
import type { PipelineDependencies } from './pipeline.types';

/**
 * Whether a likely buyer promotes launches for a living: their last posts with
 * `x.getUserPosts` (on LinkedIn, `linkedin.extractProfilePostActivity`, whose reshares count
 * as reposts), reposts counted apart, then two Jev questions. `getUserPosts` answers
 * `{ fallbackErrorMessage }` when X's rate limit is hit, which is retried with backoff.
 * A check that still fails keeps the person, unchecked.
 */
export async function checkPromoter(
  { runner, waitForX, sleep }: PipelineDependencies,
  user: XUser,
  postCreatedAt: string
): Promise<PromoterCheck> {
  const retry = {
    retries: PROMOTER_CONFIG.retries,
    delayMilliseconds: PROMOTER_CONFIG.retryDelayMilliseconds,
    sleep
  };
  try {
    const isLinkedIn = getHandlePlatform(user.handle) === 'linkedin';
    const output = await runWithRetry(
      async () => {
        if (isLinkedIn === true) {
          return runner.runConnector('linkedin', 'extractProfilePostActivity', {
            linkedinProfileUrl: buildProfileURL(user.handle)
          });
        }
        await waitForX();
        return runner.runConnector('x', 'getUserPosts', {
          handle: user.handle,
          limit: PROMOTER_CONFIG.postLimit
        });
      },
      { ...retry, isAnswer: (result) => Array.isArray(result) }
    );
    const posts: XWrittenPost[] =
      isLinkedIn === true
        ? parseLinkedInActivity(parseRecords(output), user)
        : parseRecords(output).map(parseWrittenPost);
    const activity = getRecentActivity(posts, user.handle, postCreatedAt);
    const verdict = await runWithRetry(
      () =>
        runner.runConnector('typesafe', 'evaluate', {
          state: buildPromoterState(user, activity),
          questions: buildPromoterQuestions()
        }),
      { ...retry, isAnswer: checkHasAnswers }
    );
    return decidePromoter(verdict, user.followersCount, activity);
  } catch (error) {
    const reason = error instanceof NoAnswerError ? 'no recent posts' : String(error);
    console.error(`The promoter check skipped one person: ${reason}`);
    return NOT_CHECKED;
  }
}
