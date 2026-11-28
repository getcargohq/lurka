import type {
  ContactView,
  OrganizationListParameterField,
  OrganizationSortKey,
  OrganizationView
} from '../types';

export const organizationViews: Array<{ view: OrganizationView; label: string }> = [
  { view: 'all', label: 'All' },
  { view: 'saved', label: 'Saved' },
  { view: 'fastest-growing', label: 'Fastest growing' },
  { view: 'new', label: 'New companies' }
];

export const contactViews: Array<{ view: ContactView; label: string }> = [
  { view: 'all', label: 'All' },
  { view: 'new-and-active', label: 'New and active' },
  { view: 'recently-inactive', label: 'Recently inactive' },
  { view: 'most-active', label: 'Most active this week' }
];

export const organizationSortOptions: Array<{ value: OrganizationSortKey; label: string }> = [
  { value: 'organizationScore', label: 'Company score' },
  { value: 'name', label: 'Name' },
  { value: 'contactCount', label: 'Contacts' },
  { value: 'contactGrowthPercent', label: 'Contact growth' },
  { value: 'employeeCount', label: 'Size' }
];

export const organizationColumns = [
  'Name',
  'Org. tags',
  'Company score',
  'Contacts',
  'Contact growth',
  'Size',
  '90-day activity',
  ''
];

export const organizationCellWidths = [
  'w-36',
  'w-28',
  'w-20',
  'w-6',
  'w-10',
  'w-10',
  'w-20',
  'w-6'
];

export const contactColumns = [
  'Name',
  'Title',
  'Organization',
  'Lead score',
  'Tags',
  'Last active',
  'Activity count'
];

export const contactCellWidths = ['w-32', 'w-36', 'w-28', 'w-20', 'w-28', 'w-16', 'w-6'];

export const tablePageSize = 20;

export const organizationListParameterNames: Record<OrganizationListParameterField, string> = {
  view: 'view',
  search: 'search',
  scoreBand: 'score',
  industry: 'industry',
  sortBy: 'sort',
  sortDirection: 'direction',
  pageNumber: 'page'
};

export const fastestGrowingThreshold = 150;
