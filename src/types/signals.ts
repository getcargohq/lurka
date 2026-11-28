import type { MomentSlug } from './common';

export type SignalKind =
  | 'fundraising'
  | 'jobOffers'
  | 'jobChanges'
  | 'socialMentions'
  | 'techAdoption';

/** Market-wide, or only the companies (or their people) the workspace watches. */
export type SignalReach = 'market' | 'watchlist';

export type CompanySize =
  | '1-10'
  | '11-50'
  | '51-200'
  | '201-500'
  | '501-1000'
  | '1001-5000'
  | '5001-10000'
  | '10001+';

export type FundingStage = 'pre_seed' | 'seed' | 'series_a' | 'series_b' | 'series_c';

/** One shape for every kind; each kind reads only the fields its catalog entry lists. */
export type SignalFilters = {
  companySizes: CompanySize[];
  /** Job posts: titles posted. Job changes: titles people start in. */
  jobTitles: string[];
  keywords: string[];
  tool: string;
  fundingStages: FundingStage[];
};

export type SignalFilterField = keyof SignalFilters;

export type SignalDraft = {
  kind: SignalKind;
  name: string;
  reach: SignalReach;
  filters: SignalFilters;
  dailyLeadLimit: number;
};

export type Signal = SignalDraft & {
  /** The Cargo model behind it. */
  id: string;
};

export type SignalKindInfo = {
  kind: SignalKind;
  extractorSlug: string;
  moment: MomentSlug;
  title: string;
  description: string;
  canWatch: boolean;
  /** Cargo credits per lead delivered. */
  creditsPerLead: Record<SignalReach, number>;
  fields: SignalFilterField[];
  /** A field that must hold something before the signal can run. */
  requiredField: SignalFilterField | null;
};
