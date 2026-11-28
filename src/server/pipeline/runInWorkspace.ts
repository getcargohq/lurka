import 'server-only';
import type { Api } from '@cargo-ai/api';
import { createPacer } from '../../lib/concurrency';
import type { JudgedPerson, PostAnalysis, ReadProgress } from '../../types';
import { analyzePost } from './analyzePost';
import { createCargoActionRunner } from './cargoActionRunner';
import { enrichBuyers } from './enrich';

/** The `x` connector allows 10 calls a second. */
const xCallsPerSecond = 10;

type RunOptions = {
  sellsTo: string | null;
  shouldEnrich: boolean;
  onProgress?: (progress: ReadProgress) => void;
};

/** The whole pipeline for a post, as the Cargo user behind `api`. */
export function runPipeline(api: Api, postID: string, options: RunOptions): Promise<PostAnalysis> {
  return analyzePost(
    { runner: createCargoActionRunner(api), waitForX: createPacer(xCallsPerSecond).wait },
    postID,
    { ...options, getNow: () => new Date() }
  );
}

/** Only the work emails, for people already judged: what signing in adds to a public read. */
export function runEnrichment(api: Api, people: JudgedPerson[]): Promise<JudgedPerson[]> {
  return enrichBuyers(createCargoActionRunner(api), people);
}
