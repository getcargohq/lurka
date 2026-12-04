import { runWithRetry } from '../../lib/concurrency';
import {
  buildJudgeQuestions,
  buildJudgeState,
  checkHasAnswers,
  parseJudgement
} from '../../lib/jev';
import { JUDGE_CONFIG } from '../../lib/lurkaConfig';
import { getHandlePlatform } from '../../lib/platform';
import type { Engager, Judgement } from '../../types';
import type { PipelineDependencies } from './pipeline.types';

const UNJUDGED: Judgement = {
  role: 'unrelated',
  roleConfidence: 0,
  buyerScore: 0,
  genuineInterest: 0
};

/**
 * Jev's three answers about one person, retried when it fails or answers nothing. A person
 * it still cannot judge is left out of the buyers rather than failing the whole post.
 */
export async function judgePerson(
  { runner, sleep }: PipelineDependencies,
  engager: Engager,
  sellsTo: string,
  postDescription: string
): Promise<Judgement> {
  try {
    const output = await runWithRetry(
      () =>
        runner.runConnector('typesafe', 'evaluate', {
          state: buildJudgeState(engager, postDescription),
          questions: buildJudgeQuestions(sellsTo, getHandlePlatform(engager.user.handle))
        }),
      {
        retries: JUDGE_CONFIG.retries,
        delayMilliseconds: JUDGE_CONFIG.retryDelayMilliseconds,
        sleep,
        isAnswer: checkHasAnswers
      }
    );
    return parseJudgement(output);
  } catch (error) {
    console.error(`Jev could not judge one person: ${String(error)}`);
    return UNJUDGED;
  }
}
