import { genericICP } from '../../lib/jev';
import { buildSellsToRequest, readSellsTo } from '../../lib/sellsTo';
import type { XPost } from '../../types';
import type { ActionRunner } from './pipeline.types';

/**
 * Who the post's author sells to, from their profile, website and the post: one LLM call,
 * so nobody has to describe their product before seeing a result. The website is passed as
 * its address; its pages are not fetched.
 */
export async function inferSellsTo(runner: ActionRunner, post: XPost): Promise<string> {
  try {
    return readSellsTo(await runner.runConnector('openAi', 'instruct', buildSellsToRequest(post)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return genericICP;
  }
}
