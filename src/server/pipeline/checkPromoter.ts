import { NoAnswerError, runWithRetry } from '../../lib/concurrency';
import { checkHasAnswers } from '../../lib/jev';
import { PROMOTER_CONFIG } from '../../lib/lurkaConfig';
import {
  buildPromoterQuestions,
  buildPromoterState,
  decidePromoter,
  getRecentActivity,
  NOT_CHECKED
} from '../../lib/promoter';
import { parseRecords } from '../../lib/records';
import { parseWrittenPost } from '../../lib/xParsing';
import type { Profile, PromoterCheck } from '../../types';
import type { PipelineDependencies } from './pipeline.types';

/**
 * Whether a likely buyer promotes launches for a living: their last posts with
 * `x.getUserPosts`, reposts counted apart, then two Jev questions. `getUserPosts` answers
 * `{ fallbackErrorMessage }` when X's rate limit is hit, which is retried with backoff.
 * A check that still fails keeps the person, unchecked.
 */
export async function checkPromoter(
  { runner, waitForX, sleep }: PipelineDependencies,
  user: Profile,
  postCreatedAt: string
): Promise<PromoterCheck> {
  const retry = {
    retries: PROMOTER_CONFIG.retries,
    delayMilliseconds: PROMOTER_CONFIG.retryDelayMilliseconds,
    sleep
  };
  try {
    const output = await runWithRetry(
      async () => {
        await waitForX();
        return runner.runConnector('x', 'getUserPosts', {
          handle: user.handle,
          limit: PROMOTER_CONFIG.postLimit
        });
      },
      { ...retry, isAnswer: (result) => Array.isArray(result) }
    );
    const activity = getRecentActivity(
      parseRecords(output).map(parseWrittenPost),
      user.handle,
      postCreatedAt
    );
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
    const reason = error instanceof NoAnswerError ? 'no posts from X' : String(error);
    console.error(`The promoter check skipped one person: ${reason}`);
    return NOT_CHECKED;
  }
}
