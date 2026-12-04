import type { RefObject } from 'react';
import type { EngagementKind } from './engagement';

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

/** One face at one moment of the explainer: its step, where it is, how big and how visible. */
export type FaceFrame = {
  phase: 'waiting' | 'travelling' | 'docking' | 'reading' | 'leaving' | 'landed';
  x: number;
  y: number;
  size: number;
  opacity: number;
  /** Jev has given its verdict on this face. */
  isJudged: boolean;
};

/** What Jev shows in the explainer: who it is reading, whether it has judged them, or done. */
export type ExplainerReading = {
  person: ExplainerPerson | null;
  isJudged: boolean;
  isDone: boolean;
};

/** The explainer's windows, measured to place the lanes and the faces. */
export type ExplainerElements = {
  post: HTMLElement;
  jev: HTMLElement;
  slot: HTMLElement;
  buyers: HTMLElement;
  others: HTMLElement;
};

/** The explainer's elements the loop moves and writes into. */
export type ExplainerRefs = {
  stage: RefObject<HTMLDivElement | null>;
  post: RefObject<HTMLDivElement | null>;
  jev: RefObject<HTMLDivElement | null>;
  slot: RefObject<HTMLSpanElement | null>;
  buyers: RefObject<HTMLDivElement | null>;
  others: RefObject<HTMLDivElement | null>;
  faces: RefObject<(HTMLSpanElement | null)[]>;
  lines: RefObject<(SVGPathElement | null)[]>;
  svg: RefObject<SVGSVGElement | null>;
  buyerCount: RefObject<HTMLElement | null>;
  otherCount: RefObject<HTMLElement | null>;
  sortedCount: RefObject<HTMLSpanElement | null>;
  progress: RefObject<HTMLSpanElement | null>;
};
