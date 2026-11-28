import type { MomentSlug, Priority, ScoreBand, SortDirection } from './common';
import type { Contact } from './contacts';

export type OrganizationView = 'all' | 'saved' | 'fastest-growing' | 'new';

export type OrganizationSortKey =
  | 'organizationScore'
  | 'name'
  | 'contactCount'
  | 'contactGrowthPercent'
  | 'employeeCount';

export type OrganizationListQuery = {
  view: OrganizationView;
  search: string;
  scoreBand: ScoreBand | 'any';
  industry: string;
  sortBy: OrganizationSortKey;
  sortDirection: SortDirection;
  limit: number;
  offset: number;
  pageNumber: number;
};

export type OrganizationFilterValues = Pick<
  OrganizationListQuery,
  'scoreBand' | 'industry' | 'sortBy' | 'sortDirection'
>;

export type OrganizationListParameterField = Exclude<
  keyof OrganizationListQuery,
  'limit' | 'offset'
>;

export type OrganizationListPath = '/app/organizations' | `/app/organizations?${string}`;

export type OrganizationEvent = {
  eventID: string;
  organizationID: string;
  momentSlug: MomentSlug;
  occurredAt: string;
  summary: string;
  sourceLabel: string;
  sourceURL: string;
};

export type IndustryOption = {
  value: string;
  label: string;
};

export type Organization = {
  organizationID: string;
  name: string;
  domain: string;
  industry: string;
  location: string;
  about: string;
  employeeCount: number;
  tags: string[];
  organizationScore: number;
  scoreBand: ScoreBand;
  keyFactors: string[];
  contactCount: number;
  contactGrowthPercent: number;
  weeklyActivityCounts: number[];
  firstSeenAt: string;
  isSaved: boolean;
  isInCRM: boolean;
  crmOwnerName: string | null;
};

export type SuggestedMessage = {
  text: string;
  variantIndex: number;
};

export type OrganizationDetail = {
  organization: Organization;
  priority: Priority | null;
  whyNow: OrganizationEvent | null;
  whyNowReason: string | null;
  suggestedMessage: SuggestedMessage | null;
  recentEvents: OrganizationEvent[];
  contacts: Contact[];
  primaryContact: Contact | null;
  feedback: boolean | null;
};

export type CompanyStateValues = Partial<{
  is_saved: boolean;
  is_in_crm: boolean;
  crm_id: string;
  crm_owner_id: string;
  crm_owner_name: string;
  suggested_message: string;
  message_variant: number;
  tags: string[];
}>;
