import type { EngagementKind } from './x';

/** Where someone who engaged ends up in the explainer: with the buyers, or in one of the other groups. */
export type ExplainerVerdict = 'could buy' | 'creator' | 'engineer' | 'bot or promoter' | 'other';

/** One person the explainer walks through Jev: a made-up face, how they engaged, and the verdict. */
export type ExplainerPerson = {
  seed: number;
  kind: EngagementKind;
  isBuyer: boolean;
  verdict: ExplainerVerdict;
  /** What Jev shows while reading: a buyer's real paraphrase, or a neutral line for anyone else. */
  said: string;
};

/** A box inside the explainer's stage, in pixels from the stage's top left corner. */
export type ExplainerBox = { x: number; y: number; width: number; height: number };

/** Where the explainer's windows sit, measured after layout and again on resize. */
export type ExplainerGeometry = {
  post: ExplainerBox;
  jev: ExplainerBox;
  slot: ExplainerBox;
  buyers: ExplainerBox;
  others: ExplainerBox;
  /** Stacked on a phone: the post above Jev above the two outcomes. */
  isVertical: boolean;
  /** Milliseconds a face takes from the post to Jev. */
  travel: number;
};

/** Everything one run of the explainer animation changes from frame to frame. */
export type ExplainerRun = {
  clock: number;
  last: number;
  frame: number;
  roundStart: number;
  endedAt: number;
  isOnScreen: boolean;
  shownBuyers: number;
  shownOthers: number;
  shownRead: number;
  docked: boolean[];
  judged: boolean[];
  landed: boolean[];
  geometry: ExplainerGeometry | null;
};
