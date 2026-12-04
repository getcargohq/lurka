import { GENERIC_ICP } from '../../lib/jev';
import { buildSellsToRequest, parseSellsTo } from '../../lib/sellsTo';
import type { SourcePost } from '../../types';
import type { ActionRunner } from './pipeline.types';

/**
 * Who the post's author sells to, from their profile, website and the post: one LLM call,
 * so nobody has to describe their product before seeing an answer. The website is passed as
 * its address; its pages are not fetched.
 */
export async function inferSellsTo(runner: ActionRunner, post: SourcePost): Promise<string> {
  try {
    return parseSellsTo(await runner.runConnector('openAi', 'instruct', buildSellsToRequest(post)));
  } catch (error) {
    console.error(`Who the author sells to was not inferred: ${String(error)}`);
    return GENERIC_ICP;
  }
}
