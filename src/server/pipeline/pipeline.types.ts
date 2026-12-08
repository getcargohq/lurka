import type { AutocompleteOption, PostCard, ReadProgress } from '../../types';

/**
 * The Cargo calls the pipeline makes, behind one port so tests fake it at the Cargo boundary.
 * A connector call resolves to the run's `runContext.action`: an array for list actions, an
 * object for Jev. A tool resolves to the whole run context.
 */
export type ActionRunner = {
  runConnector: (
    integrationSlug: string,
    actionSlug: string,
    data: Record<string, unknown>
  ) => Promise<unknown>;
  /**
   * A connector action that writes, such as a post: never tried again when it hangs, since the
   * first try may still have gone through.
   */
  runConnectorOnce: (
    integrationSlug: string,
    actionSlug: string,
    data: Record<string, unknown>
  ) => Promise<unknown>;
  /**
   * An autocomplete of the workspace's connector for the integration, such as
   * `x.listAccounts`, as the value and label pairs Cargo lists.
   */
  runAutocomplete: (integrationSlug: string, slug: string) => Promise<AutocompleteOption[]>;
  /** A Cargo preset tool by template slug, such as `email_waterfall`. */
  runTool: (templateSlug: string, data: Record<string, unknown>) => Promise<unknown>;
  /** Credits the runs so far used, as Cargo reported them. */
  getCreditsUsed: () => number;
};

export type PipelineDependencies = {
  runner: ActionRunner;
  /** Spaces X calls: the connector allows 10 a second. */
  waitForX: () => Promise<void>;
  /** How retries wait. Tests pass one that does not. */
  sleep?: (milliseconds: number) => Promise<void>;
  getNow: () => Date;
};

export type AnalyzeOptions = {
  /** Who to sort buyers for. Null infers it from the post author's profile. */
  sellsTo: string | null;
  /** Public reads write paraphrases for the blurred rows; signed-in reads show the words. */
  shouldParaphrase: boolean;
  /** The most people this read sorts, writers first: `peopleConfig.publicSortCap` or `workspaceSortCap`. */
  sortCap: number;
  /**
   * How long sorting may run, from the start of the read. A request on Vercel lives 800 s at
   * most, so a huge post stops starting new people here and is answered from those sorted,
   * which the answer calls a sample. `peopleConfig.sortMilliseconds`.
   */
  sortMilliseconds: number;
  /** False skips the paid promoter check on likely buyers: nobody is set aside as a promoter. */
  shouldCheckPromoters?: boolean;
  /** Told as the read moves on, for the reading screen. */
  onProgress?: (progress: ReadProgress) => void;
  /** Told once the post itself is read, before anyone is sorted. */
  onPost?: (post: PostCard) => void;
};

export type ContactAnswer =
  | { outcome: 'found'; value: string }
  | { outcome: 'notFound'; message: string }
  | { outcome: 'notEligible'; message: string };
