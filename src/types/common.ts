export type MomentSlug =
  | 'fan-changed-jobs'
  | 'raised-money'
  | 'hiring'
  | 'posted-about-problem'
  | 'started-using-tool';

export type Priority = 'call-today' | 'worth-a-look';

export type ScoreBand = 'Excellent' | 'Good' | 'Fair' | 'Not a fit';

export type ConnectionSlug = 'hubspot' | 'salesforce' | 'slack';

export type SortDirection = 'ascending' | 'descending';

export type SearchParamValue = string | string[] | undefined;

export type SearchParams = Record<string, SearchParamValue>;

export type Page<Item> = {
  items: Item[];
  totalCount: number;
};

export type Moment = {
  slug: MomentSlug;
  title: string;
  description: string;
  shortLabel: string;
};
