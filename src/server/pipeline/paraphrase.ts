import {
  buildParaphraseRequest,
  checkIsParaphraseSafe,
  getPreviewEngagement,
  parseParaphrases
} from '../../lib/paraphrase';
import { publicConfig } from '../../lib/realreachConfig';
import type { JudgedPerson } from '../../types';
import type { ActionRunner } from './pipeline.types';

/**
 * Paraphrases of what the top buyers wrote, for the blurred rows of a public answer, by the
 * same index: one LLM call for all of them. A paraphrase that is not safe to show (it lifts
 * their words, or names someone) is left empty, and the row says how they engaged instead.
 */
export async function paraphraseBuyers(
  runner: ActionRunner,
  rankedBuyers: JudgedPerson[]
): Promise<string[]> {
  const texts = rankedBuyers.slice(0, publicConfig.paraphraseCount).map((person) => {
    const engagement = getPreviewEngagement(person);
    return engagement !== undefined ? engagement.text : '';
  });
  if (texts.every((text) => text === '') === true) return [];
  try {
    const paraphrases = parseParaphrases(
      await runner.runConnector('openAi', 'instruct', buildParaphraseRequest(texts))
    );
    return texts.map((text, index) => {
      const paraphrase = paraphrases[index];
      if (text === '' || paraphrase === undefined) return '';
      return checkIsParaphraseSafe(text, paraphrase) === true ? paraphrase : '';
    });
  } catch (error) {
    console.error(`The paraphrases were not written: ${String(error)}`);
    return [];
  }
}
