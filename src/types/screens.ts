export type PeopleView = 'warmest' | 'said' | 'company';

export type SettingsTab = 'you' | 'workspace';

export type PostFilter = 'all' | 'said' | 'email';

export type PostOrder = 'warmest' | 'latest';

export type Stat = {
  label: string;
  value: string;
  /** The one figure about buyers, in pink. */
  isBuyer?: boolean;
};
