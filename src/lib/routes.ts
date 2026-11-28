import type { Route } from 'next';
import type {
  ContactListQuery,
  ContactListSearch,
  ContactView,
  SearchParams,
  SearchParamValue,
  SettingsTab
} from '../types';
import { contactViews, tablePageSize } from './tables';

export const todayPath = '/app';

export const onboardingPath = '/app/onboarding';

export const updatingPath = '/app/updating';

/**
 * Any sign-in Cargo offers, back to the product. Cargo's sign-in checks where
 * it returns to. Mounted by the proxy, so not a route Next.js knows.
 */
export const signInPath = `/auth/login?returnTo=${encodeURIComponent(todayPath)}` as Route;

export function buildOrganizationPath(organizationID: string): `/app/organizations/${string}` {
  return `/app/organizations/${encodeURIComponent(organizationID)}`;
}

export function buildContactPath(contactID: string): `/app/contacts/${string}` {
  return `/app/contacts/${encodeURIComponent(contactID)}`;
}

function readContactView(value: string): ContactView {
  const contactView = contactViews.find((candidate) => candidate.view === value);
  return contactView !== undefined ? contactView.view : 'all';
}

function readPageNumber(value: string): number {
  return /^[1-9]\d*$/.test(value) === true ? Number(value) : 1;
}

export function readContactListQuery(searchParams: SearchParams): ContactListQuery {
  const page = readFirstValue(searchParams.page);
  const view = readFirstValue(searchParams.view);
  const search = readFirstValue(searchParams.search);
  const pageNumber = readPageNumber(page !== undefined ? page : '');
  return {
    view: readContactView(view !== undefined ? view : ''),
    search: search !== undefined ? search : '',
    pageNumber,
    limit: tablePageSize,
    offset: (pageNumber - 1) * tablePageSize
  };
}

export function buildContactsPath({
  view,
  search,
  pageNumber
}: ContactListSearch): '/app/contacts' | `/app/contacts?${string}` {
  const searchParams = new URLSearchParams();
  if (view !== 'all') searchParams.set('view', view);
  if (search !== '') searchParams.set('search', search);
  if (pageNumber > 1) searchParams.set('page', String(pageNumber));
  const queryString = searchParams.toString();
  return queryString !== '' ? `/app/contacts?${queryString}` : '/app/contacts';
}

export function readFirstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) === true ? value[0] : value;
}

const settingsTabs: SettingsTab[] = ['you', 'project', 'workspace'];

export function readSettingsTab(value: SearchParamValue): SettingsTab {
  const first = readFirstValue(value);
  const tab = settingsTabs.find((candidate) => candidate === first);
  return tab !== undefined ? tab : 'you';
}
