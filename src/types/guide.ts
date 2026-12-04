/** One part of a guide: a heading, its paragraphs, and the steps of a method when it has one. */
export type GuideSection = {
  heading: string;
  paragraphs: string[];
  steps: string[];
};

/** A public guide page, written for one search on Google. */
export type Guide = {
  slug: string;
  /** The page title in search results and the browser tab. */
  title: string;
  /** The search result's description. */
  description: string;
  /** The page's one H1: the answer to the search. */
  heading: string;
  lede: string;
  sections: GuideSection[];
  proofHeading: string;
  proofText: string;
  /** What the footer and the other guides call this one. */
  linkLabel: string;
};
