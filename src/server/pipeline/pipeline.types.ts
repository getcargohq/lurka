import type { ReadProgress } from '../../types';

/**
 * The Cargo calls the pipeline makes, behind one port so tests fake it at the Cargo boundary.
 * Each resolves to the run's `runContext.action`: an array for list actions, an object for Jev.
 */
export type ActionRunner = {
  runConnector: (
    integrationSlug: string,
    actionSlug: string,
    data: Record<string, unknown>
  ) => Promise<unknown>;
  /** A Cargo preset tool by template slug, such as `email_waterfall`. Resolves to the run context. */
  runTool: (templateSlug: string, data: Record<string, unknown>) => Promise<unknown>;
};

export type PipelineDependencies = {
  runner: ActionRunner;
  /** Spaces X calls: the connector allows 10 a second. */
  waitForX: () => Promise<void>;
  /** How retries wait. Tests pass one that does not. */
  sleep?: (milliseconds: number) => Promise<void>;
};

export type AnalyzeOptions = {
  /** Who to judge buyers for. Null infers it from the post author's profile. */
  sellsTo: string | null;
  /** Signed in only, on the person's own credits. */
  shouldEnrich: boolean;
  getNow: () => Date;
  /** Told as the read moves on, for the live progress line. */
  onProgress?: (progress: ReadProgress) => void;
};
