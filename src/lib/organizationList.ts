import type { z } from 'zod';
import type {
  Organization,
  OrganizationListParameterField,
  OrganizationListPath,
  OrganizationListQuery,
  PendingSave,
  SearchParams,
  SearchParamValue
} from '../types';
import { countPages } from './format';
import { readFirstValue } from './routes';
import { organizationListParameterNames, tablePageSize } from './tables';
import { organizationListQuery } from './validators';

function readField<Value>(schema: z.ZodType<Value>, value: SearchParamValue): Value {
  const result = schema.safeParse(readFirstValue(value));
  return result.success === true ? result.data : schema.parse(undefined);
}

export function readOrganizationListQuery(searchParams: SearchParams): OrganizationListQuery {
  const { shape } = organizationListQuery;
  const names = organizationListParameterNames;
  const pageNumber = Math.max(
    1,
    Number(readField(shape.pageNumber, searchParams[names.pageNumber]))
  );
  return {
    view: readField(shape.view, searchParams[names.view]),
    search: readField(shape.search, searchParams[names.search]),
    scoreBand: readField(shape.scoreBand, searchParams[names.scoreBand]),
    industry: readField(shape.industry, searchParams[names.industry]),
    sortBy: readField(shape.sortBy, searchParams[names.sortBy]),
    sortDirection: readField(shape.sortDirection, searchParams[names.sortDirection]),
    limit: tablePageSize,
    offset: (pageNumber - 1) * tablePageSize,
    pageNumber
  };
}

const defaultOrganizationListQuery = readOrganizationListQuery({});

const parameterFields = Object.keys(
  organizationListParameterNames
) as OrganizationListParameterField[];

export function buildOrganizationListPath(query: OrganizationListQuery): OrganizationListPath {
  const parameters = new URLSearchParams();
  for (const field of parameterFields) {
    const value = String(query[field]);
    if (value === String(defaultOrganizationListQuery[field])) continue;
    parameters.set(organizationListParameterNames[field], value);
  }
  const queryString = parameters.toString();
  return queryString !== '' ? `/app/organizations?${queryString}` : '/app/organizations';
}

export function buildLastPagePath(
  query: OrganizationListQuery,
  totalCount: number
): OrganizationListPath | null {
  const lastPageNumber = countPages(totalCount, query.limit);
  if (query.pageNumber <= lastPageNumber) return null;
  return buildOrganizationListPath({ ...query, pageNumber: lastPageNumber });
}

export function readOrganizationListPath(path: OrganizationListPath): OrganizationListQuery {
  const queryString = path.split('?')[1];
  return readOrganizationListQuery(
    Object.fromEntries(new URLSearchParams(queryString !== undefined ? queryString : ''))
  );
}

export function describeEmptyOrganizationList(query: OrganizationListQuery): string {
  const isNarrowed = query.search !== '' || query.scoreBand !== 'any' || query.industry !== '';
  if (query.view === 'saved' && isNarrowed === false) {
    return 'Nothing saved yet. Use the bookmark on any company to keep it here.';
  }
  if (isNarrowed === false) {
    return 'No companies yet. They show up here once a signal finds one, usually the next morning.';
  }
  return 'No companies match. Try clearing a filter.';
}

export function showPendingSaves(
  items: Organization[],
  pendingSaves: Record<string, PendingSave>,
  now: number
): Organization[] {
  const pending = Object.values(pendingSaves)
    .filter((pendingSave) => pendingSave.expiresAt > now)
    .map((pendingSave) => pendingSave.organization);
  const pendingByID = new Map(
    pending.map((organization) => [organization.organizationID, organization])
  );
  const shownIDs = new Set(items.map((item) => item.organizationID));
  const added = pending.filter(
    (organization) =>
      organization.isSaved === true && shownIDs.has(organization.organizationID) === false
  );
  const kept = items
    .map((item) => {
      const pendingItem = pendingByID.get(item.organizationID);
      return pendingItem !== undefined ? pendingItem : item;
    })
    .filter((item) => item.isSaved);
  return [...added, ...kept];
}
