import { describe, expect, it } from 'vitest';
import type { Organization } from '../types';
import {
  buildLastPagePath,
  buildOrganizationListPath,
  describeEmptyOrganizationList,
  readOrganizationListPath,
  readOrganizationListQuery,
  showPendingSaves
} from './organizationList';

describe('readOrganizationListQuery', () => {
  it('shows every company, best score first, on the first page when the URL has no filters', () => {
    expect(readOrganizationListQuery({})).toEqual({
      view: 'all',
      search: '',
      scoreBand: 'any',
      industry: '',
      sortBy: 'organizationScore',
      sortDirection: 'descending',
      limit: 20,
      offset: 0,
      pageNumber: 1
    });
  });

  it('reads the view, search, filters, sort and page a rep picked from the URL', () => {
    const query = readOrganizationListQuery({
      view: 'saved',
      search: 'Acme',
      score: 'Good',
      industry: 'Software',
      sort: 'name',
      direction: 'ascending',
      page: '3'
    });

    expect(query).toMatchObject({
      view: 'saved',
      search: 'Acme',
      scoreBand: 'Good',
      industry: 'Software',
      sortBy: 'name',
      sortDirection: 'ascending',
      pageNumber: 3,
      offset: 40
    });
  });

  it('falls back per field when a hand-edited URL has an unknown value', () => {
    const query = readOrganizationListQuery({
      view: 'everything',
      score: 'Amazing',
      sort: 'revenue',
      direction: 'sideways',
      page: 'two',
      search: 'Acme'
    });

    expect(query).toMatchObject({
      view: 'all',
      scoreBand: 'any',
      sortBy: 'organizationScore',
      sortDirection: 'descending',
      pageNumber: 1,
      offset: 0,
      search: 'Acme'
    });
  });

  it('never asks for a page before the first one', () => {
    expect(readOrganizationListQuery({ page: '0' })).toMatchObject({ pageNumber: 1, offset: 0 });
  });

  it('uses the first value when a parameter repeats', () => {
    expect(readOrganizationListQuery({ search: ['first', 'second'] }).search).toBe('first');
  });
});

describe('buildOrganizationListPath', () => {
  it('links to the plain list when nothing differs from the defaults', () => {
    expect(buildOrganizationListPath(readOrganizationListQuery({}))).toBe('/app/organizations');
  });

  it('keeps only the choices that differ from the defaults', () => {
    const query = { ...readOrganizationListQuery({}), view: 'new' as const, pageNumber: 2 };

    expect(buildOrganizationListPath(query)).toBe('/app/organizations?view=new&page=2');
  });

  it('encodes a search so it reads back exactly as typed', () => {
    const search = "O'Neil & Sons 100%";
    const path = buildOrganizationListPath({ ...readOrganizationListQuery({}), search });
    const searchParams = Object.fromEntries(new URL(path, 'https://example.com').searchParams);

    expect(readOrganizationListQuery(searchParams).search).toBe(search);
  });

  it('round-trips every choice through the URL', () => {
    const query = readOrganizationListQuery({
      view: 'fastest-growing',
      search: 'cloud',
      score: 'Excellent',
      industry: 'Fintech',
      sort: 'employeeCount',
      direction: 'ascending',
      page: '4'
    });
    const path = buildOrganizationListPath(query);
    const searchParams = Object.fromEntries(new URL(path, 'https://example.com').searchParams);

    expect(readOrganizationListQuery(searchParams)).toEqual(query);
  });
});

describe('buildLastPagePath', () => {
  it('sends a page past the end to the last page, keeping the other choices', () => {
    const query = readOrganizationListQuery({ score: 'Good', page: '99' });

    expect(buildLastPagePath(query, 47)).toBe('/app/organizations?score=Good&page=3');
  });

  it('sends a page past the end of an empty list to the first page', () => {
    expect(buildLastPagePath(readOrganizationListQuery({ page: '99' }), 0)).toBe(
      '/app/organizations'
    );
  });

  it('leaves the last page and earlier pages alone', () => {
    expect(buildLastPagePath(readOrganizationListQuery({ page: '3' }), 47)).toBeNull();
    expect(buildLastPagePath(readOrganizationListQuery({ page: '2' }), 40)).toBeNull();
  });

  it('moves page 3 back to page 2 when exactly 40 companies fill two pages', () => {
    expect(buildLastPagePath(readOrganizationListQuery({ page: '3' }), 40)).toBe(
      '/app/organizations?page=2'
    );
  });
});

describe('readOrganizationListPath', () => {
  it('reads back the choices a list link was built from', () => {
    const query = readOrganizationListQuery({ view: 'new', score: 'Fair', page: '2' });

    expect(readOrganizationListPath(buildOrganizationListPath(query))).toEqual(query);
  });

  it('reads the plain list link as the defaults', () => {
    expect(readOrganizationListPath('/app/organizations')).toEqual(readOrganizationListQuery({}));
  });
});

describe('describeEmptyOrganizationList', () => {
  const savedView = { ...readOrganizationListQuery({}), view: 'saved' as const };

  it('invites the rep to save companies when nothing is saved', () => {
    expect(describeEmptyOrganizationList(savedView)).toBe(
      'Nothing saved yet. Use the bookmark on any company to keep it here.'
    );
  });

  it('says companies come from signals when the workspace has none yet', () => {
    expect(describeEmptyOrganizationList({ ...savedView, view: 'all' })).toBe(
      'No companies yet. They show up here once a signal finds one, usually the next morning.'
    );
  });

  it('says no saved company matches when a search finds nothing', () => {
    expect(describeEmptyOrganizationList({ ...savedView, search: 'zzz' })).toBe(
      'No companies match. Try clearing a filter.'
    );
  });

  it('says no saved company matches when a filter finds nothing', () => {
    expect(describeEmptyOrganizationList({ ...savedView, industry: 'Software' })).toBe(
      'No companies match. Try clearing a filter.'
    );
  });
});

describe('showPendingSaves', () => {
  const now = 1_000_000;
  const litware = { organizationID: 'litware', name: 'Litware', isSaved: true } as Organization;
  const contoso = { organizationID: 'contoso', name: 'Contoso', isSaved: true } as Organization;

  it('lists a company saved a moment ago before the server knows about it', () => {
    const shown = showPendingSaves(
      [contoso],
      { litware: { organization: litware, expiresAt: now + 60_000 } },
      now
    );

    expect(shown.map((organization) => organization.name)).toEqual(['Litware', 'Contoso']);
  });

  it('drops a company unsaved a moment ago that the server still lists', () => {
    const shown = showPendingSaves(
      [litware, contoso],
      { litware: { organization: { ...litware, isSaved: false }, expiresAt: now + 60_000 } },
      now
    );

    expect(shown.map((organization) => organization.name)).toEqual(['Contoso']);
  });

  it('lists a company once when the server has caught up', () => {
    const shown = showPendingSaves(
      [litware],
      { litware: { organization: litware, expiresAt: now + 60_000 } },
      now
    );

    expect(shown).toHaveLength(1);
  });

  it('ignores a pending save older than a minute', () => {
    const shown = showPendingSaves(
      [contoso],
      { litware: { organization: litware, expiresAt: now - 1 } },
      now
    );

    expect(shown.map((organization) => organization.name)).toEqual(['Contoso']);
  });
});
