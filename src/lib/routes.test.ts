import { describe, expect, it } from 'vitest';
import {
  buildContactPath,
  buildContactsPath,
  buildOrganizationPath,
  readContactListQuery
} from './routes';

describe('buildOrganizationPath', () => {
  it('links to the organization profile', () => {
    expect(buildOrganizationPath('41592649210')).toBe('/app/organizations/41592649210');
  });

  it('keeps an ID with a slash or space inside one path segment', () => {
    expect(buildOrganizationPath('acme/inc 2')).toBe('/app/organizations/acme%2Finc%202');
  });
});

describe('buildContactPath', () => {
  it('links to the contact profile', () => {
    expect(buildContactPath('98765')).toBe('/app/contacts/98765');
  });

  it('keeps an ID with a question mark inside one path segment', () => {
    expect(buildContactPath('person?tab=1')).toBe('/app/contacts/person%3Ftab%3D1');
  });
});

describe('readContactListQuery', () => {
  it('shows the first page of all contacts when the address has no filters', () => {
    expect(readContactListQuery({})).toEqual({
      view: 'all',
      search: '',
      pageNumber: 1,
      limit: 20,
      offset: 0
    });
  });

  it('reads the view, search and page a rep shared in a link', () => {
    expect(readContactListQuery({ view: 'most-active', search: 'maria', page: '3' })).toEqual({
      view: 'most-active',
      search: 'maria',
      pageNumber: 3,
      limit: 20,
      offset: 40
    });
  });

  it('falls back to defaults for a view or page that does not exist', () => {
    const query = readContactListQuery({ view: 'everyone', page: '0' });
    expect(query.view).toBe('all');
    expect(query.pageNumber).toBe(1);
    expect(query.offset).toBe(0);
  });

  it('ignores a page that is not a whole number', () => {
    expect(readContactListQuery({ page: '2.5' }).pageNumber).toBe(1);
    expect(readContactListQuery({ page: '-2' }).pageNumber).toBe(1);
  });

  it('uses the first value when a parameter repeats', () => {
    const query = readContactListQuery({
      view: ['new-and-active', 'most-active'],
      page: ['2', '5']
    });
    expect(query.view).toBe('new-and-active');
    expect(query.pageNumber).toBe(2);
  });
});

describe('buildContactsPath', () => {
  it('links to the plain list when nothing is filtered', () => {
    expect(buildContactsPath({ view: 'all', search: '', pageNumber: 1 })).toBe('/app/contacts');
  });

  it('keeps the view, search and page in the address', () => {
    expect(buildContactsPath({ view: 'recently-inactive', search: 'acme', pageNumber: 2 })).toBe(
      '/app/contacts?view=recently-inactive&search=acme&page=2'
    );
  });

  it('round-trips a search with spaces and symbols', () => {
    const search = { view: 'all' as const, search: 'R&D lead?', pageNumber: 4 };
    const path = buildContactsPath(search);
    const searchParams = Object.fromEntries(new URL(path, 'https://example.com').searchParams);
    expect(readContactListQuery(searchParams)).toMatchObject(search);
  });
});
