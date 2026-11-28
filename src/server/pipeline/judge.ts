import { runWithRetry } from '../../lib/concurrency';
import {
  buildJudgeQuestions,
  buildJudgeState,
  checkHasAnswers,
  parseJudgement
} from '../../lib/jev';
import { judgeConfig } from '../../lib/realreachConfig';
import type { Engager, Judgement } from '../../types';
import type { PipelineDependencies } from './pipeline.types';

const unjudged: Judgement = {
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
          questions: buildJudgeQuestions(sellsTo)
        }),
      {
        retries: judgeConfig.retries,
        delayMilliseconds: judgeConfig.retryDelayMilliseconds,
        sleep,
        isAnswer: checkHasAnswers
      }
    );
    return parseJudgement(output);
  } catch (error) {
    console.error(`Jev could not judge one person: ${String(error)}`);
    return unjudged;
  }
}
