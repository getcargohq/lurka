import type { JudgedPerson, PostAnalysis, PostCard, ReadProgress } from './analysis';
import type { BoardPerson } from './board';

/** How `lurka check` prints its answer on stdout. */
export type CliFormat = 'markdown' | 'json' | 'csv';

/** Everything `lurka check` was asked to do. */
export type CheckRequest = {
  postID: string;
  /** False stops after the cost line: nothing is sorted. */
  isConfirmed: boolean;
  /** Who to sort buyers for. Null infers it from the author's profile. */
  sellsTo: string | null;
  shouldSave: boolean;
  /** Work emails to look up for the warmest buyers, 0 for none. */
  emailCount: number;
  shouldCheckPromoters: boolean;
  format: CliFormat;
  /** Buyers the markdown table shows; the rest go to the CSV file. */
  topCount: number;
  /** The most people sorted, at most `peopleConfig.workspaceSortCap`. */
  sortCap: number;
  /** How long sorting may run. Null sorts everyone up to the cap. */
  timeLimitMinutes: number | null;
  /** Reads the post again even when this machine kept an answer for it. */
  isFresh: boolean;
};

export type ParsedCommand =
  | { outcome: 'check'; request: CheckRequest }
  | { outcome: 'help'; topic: 'general' | 'check' }
  | { outcome: 'version' }
  | { outcome: 'notParsed'; message: string };

export type ParsedCount =
  | { outcome: 'parsed'; count: number }
  | { outcome: 'notParsed'; message: string };

/** Where the command writes: stdout for the answer, stderr for progress, files beside it. */
export type CliOutput = {
  writeOut: (text: string) => void;
  writeError: (text: string) => void;
  writeFile: (path: string, content: string) => Promise<void>;
};

/** The post and how many people a check would sort, read before anything is spent on sorting. */
export type PostPreview = {
  post: PostCard;
  engagedCount: number;
  sortedCount: number;
};

export type CheckRunOptions = {
  sellsTo: string | null;
  sortCap: number;
  sortMilliseconds: number;
  shouldCheckPromoters: boolean;
  onProgress: (progress: ReadProgress) => void;
};

export type SaveOutcome =
  | { outcome: 'saved'; rowCount: number }
  | { outcome: 'skipped'; message: string };

/** What the command runs on: the user's own workspace, or the test fixtures. */
export type CheckEngine = {
  kind: 'live' | 'fixtures';
  preview: (postID: string, sortCap: number) => Promise<PostPreview>;
  check: (postID: string, options: CheckRunOptions) => Promise<PostAnalysis>;
  save: (analysis: PostAnalysis) => Promise<SaveOutcome>;
  findEmails: (
    people: JudgedPerson[],
    onAnswer: (handle: string, email: string) => Promise<void>
  ) => Promise<void>;
  /** The clock warmth is computed by: the fixtures' own, so their answer never changes. */
  getNow: () => number;
};

/** An answer kept on this machine, so looking up emails after a check does not sort again. */
export type KeptAnswer = {
  keptAt: string;
  isSaved: boolean;
  analysis: PostAnalysis;
};

/** What the command needs from the world, so tests run it with no network. */
export type CliEnvironment = {
  variables: Record<string, string | undefined>;
  output: CliOutput;
  /** Null when no Cargo account is found. */
  openEngine: () => Promise<CheckEngine | null>;
  /** `fetch`, for the public share link check. */
  fetchURL: (url: string) => Promise<Response>;
  /** Where answers are kept between runs. */
  keptFolder: string;
  workingFolder: string;
};

/** A buyer as `--json` prints them. */
export type CliBuyer = {
  handle: string;
  name: string;
  url: string;
  role: string;
  title: string;
  company: string;
  companyDomain: string;
  engagement: string;
  said: string;
  warmth: number;
  reasons: string[];
  email: string;
};

export type MarkdownAnswerInput = {
  analysis: PostAnalysis;
  /** The post's buyers, warmest first. */
  people: BoardPerson[];
  topCount: number;
  /** Where every buyer was written, when they did not all fit in the table. */
  csvPath: string | null;
  /** Lines about what else happened: saving, emails, the public link. */
  notes: string[];
};
