import 'server-only';
import type { Api } from '@cargo-ai/api';
import { createPacer } from '../../lib/concurrency';
import { peopleConfig } from '../../lib/lurkaConfig';
import type { JudgedPerson, PostAnalysis } from '../../types';
import { analyzePost } from './analyzePost';
import { createCargoActionRunner } from './cargoActionRunner';
import { type ContactAnswer, type ContactKind, findEmail, findPhone } from './findContact';
import { findEmails } from './findEmails';
import type { AnalyzeOptions, PipelineDependencies } from './pipeline.types';

/** What the pipeline runs on, as the Cargo user behind `api`. */
export function buildPipelineDependencies(api: Api): PipelineDependencies {
  return {
    runner: createCargoActionRunner(api),
    waitForX: createPacer(peopleConfig.xCallsPerSecond).wait,
    getNow: () => new Date()
  };
}

/** The whole read of a post, as the Cargo user behind `api`. */
export function runPipeline(
  api: Api,
  postID: string,
  options: AnalyzeOptions
): Promise<PostAnalysis> {
  return analyzePost(buildPipelineDependencies(api), postID, options);
}

/** The buyers' work emails, in the workspace behind `api`, each answer told as it lands. */
export function runEmailLookups(
  api: Api,
  people: JudgedPerson[],
  onAnswer: (handle: string, email: string) => Promise<void>
): Promise<void> {
  return findEmails(createCargoActionRunner(api), people, onAnswer);
}

/** One person's email or phone, in the workspace behind `api`. */
export function findContactInWorkspace(
  api: Api,
  person: JudgedPerson,
  kind: ContactKind
): Promise<ContactAnswer> {
  const runner = createCargoActionRunner(api);
  return kind === 'email' ? findEmail(runner, person) : findPhone(runner, person);
}
